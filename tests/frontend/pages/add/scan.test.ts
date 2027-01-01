import { describe, expect } from 'vitest'
import { linesOf } from '../../../plugins/builders/diaryLines'
import { plain, record } from '../../../plugins/builders/foods'
import { recordedPowder } from '../../../plugins/builders/offProducts'
import { planned } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'
import { network } from '../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the scanner', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('looks up a typed code, says why it is not there, and tries again', async ({ app, page }) => {
    await planned(app)
    const crisps = { source: 'off', barcode: '3017620422003', nutrients: { energy: 530 } } as const
    await app.stored(record({ name: 'Crisps', ...crisps, sourceUrl: 'https://world.openfoodfacts.org/product/3' }))
    const powder = '7613036009102'
    const known = { [`/product/${powder}`]: { body: { code: powder, product: recordedPowder(powder) } } }
    const asked = network({ '/product/': 'offline' })
    await page.open('/scan?date=2026-12-27&meal=dinner')
    await page.type('Type the code', '1234567')
    expect(page.has('Find'), 'seven digits are no code').toBe(false)
    await page.type('Type the code', '12345678')
    await page.tap('Find')
    expect(page.text()).toContain('Not a barcode')
    expect(asked, 'which is asked nobody').toEqual([])

    await page.type('Type the code', '4006381333931')
    expect(page.text(), 'thirteen digits are looked up at once').toContain(
      'Not here, and no connection Try again New food',
    )
    network({ '/product/': { status: 404 } })
    await page.tap('Try again')
    expect(page.text()).toContain('Not in the database New food Search by name')
    expect(page.has('Try again')).toBe(false)

    await page.type('Type the code', '3017620422003')
    expect(page.sheet()).toContain('Crisps Open Food Facts')
    expect(page.sheet()).toContain('530 kcal ? Protein')
    await page.tap('About this food')
    expect(page.has('Source'), 'a link to where its numbers are from').toBe(true)
    await page.tap('Close')
    expect(page.value('Type the code'), 'ready for the next').toBe('')

    network(known)
    await page.type('Type the code', powder)
    await page.type('Amount', '20')
    expect(page.sheet()).toContain('77 kcal')
    await page.tap('Add')
    expect(document.location.search, 'and shows the day it went to').toBe('?date=2026-12-27')
    expect(page.text(), 'called as everywhere else').toContain('Nesquik Original Added to Dinner Undo')
    expect(await linesOf(app, '2026-12-27')).toEqual([expect.stringMatching(/^dinner: .* 20 g, 77.2$/)])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on from a code nobody knows to a food of their own or a search by name', async ({ app, page }) => {
    await planned(app)
    network({ '/product/': { status: 404 } })
    await page.open('/scan?date=2026-12-27&meal=dinner')
    await page.type('Type the code', '4006381333931')
    await page.tap('Search by name')
    expect(page.sheet(), 'in the meal and the day it was for').toContain('Dinner Yesterday')
    await page.open('/scan?date=2026-12-27&meal=dinner')
    await page.type('Type the code', '4006381333931')
    await page.tap('New food')
    await page.type('Name', 'Pencil bar')
    await page.type('Energy, kcal', '400')
    await page.tap('Save')
    await page.tap('Add')
    expect(await linesOf(app, '2026-12-27')).toEqual(['dinner: Pencil bar 100 g, 400'])

    await page.open('/scan')
    await page.type('Type the code', '4006')
    expect(page.row('Pencil bar'), 'a few digits find what is theirs').toBe('100 g 400')
    await page.type('Type the code', '4006381333931')
    expect(page.sheet(), 'and it is found without asking anybody').toContain('Pencil bar')

    await page.open('/contribute?name=Twin&barcode=4006381333931')
    await page.type('Energy, kcal', '1')
    await page.tap('Save')
    expect(page.text()).toContain('This barcode is already saved Show')
    await page.tap('Show')
    expect(page.sheet()).toContain('Pencil bar')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks whether a powder or a drink is weighed when the label only knows the drink', async ({ app, page }) => {
    await planned(app)
    network({ openfoodfacts: 'offline' })
    await app.stored(
      plain('cocoa', 'Cocoa', 72, {
        source: 'off',
        basisUnit: 'ml',
        qualityFlags: ['prepared'],
        barcode: '3017620422003',
      }),
    )
    await page.open('/add?meal=lunch&q=cocoa')
    await page.tap('Add Cocoa')
    expect(await linesOf(app), 'a plus cannot know').toEqual([])
    expect(page.sheet()).toContain('Powder or drink?')
    await page.tap('Powder')
    expect(page.sheet()).toContain('The label gives no values for the powder Type them in')
    expect(page.sheet()).toContain('Values are missing')
    await page.tap('Finished drink')
    await page.type('Amount', '200')
    expect(page.sheet()).toContain('144 kcal')
    await page.tap('Powder')
    await page.tap('Type them in')
    expect(page.value('Name')).toBe('Cocoa')
    expect(page.value('Energy, kcal'), 'the numbers of the drink are not those of the powder').toBe('')
    await page.type('Energy, kcal', '380')
    await page.tap('Save')
    await page.type('Amount', '15')
    await page.tap('Add')
    expect(await linesOf(app)).toEqual(['lunch: Cocoa 15 g, 57'])
  })
})
