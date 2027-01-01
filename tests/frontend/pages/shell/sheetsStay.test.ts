import { describe, expect, vi } from 'vitest'
import { linesOf } from '../../../plugins/builders/diaryLines'
import { plain, record } from '../../../plugins/builders/foods'
import { planned } from '../../../plugins/builders/planned'
import { it as onPhone } from '../../../plugins/it/phonePages'
import { network } from '../../../plugins/stubs/network'
import { type StubbedPhone, stubPhone } from '../../../plugins/stubs/phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = onPhone
  .extend('today', async ({ app, page }): Promise<void> => {
    await planned(app)
    const cola = { source: 'off', barcode: '5449000000996', basisUnit: 'ml', nutrients: { energy: 42 } } as const
    await app.stored(record({ name: 'Cola', ...cola, sourceUrl: 'https://world.openfoodfacts.org/product/5' }))
    network({ '': 'offline' })
    await page.open('/')
  })
  .extend('camera', () => (answer?: () => unknown): StubbedPhone => {
    const phone = stubPhone('BarcodeScanner')
    phone.answers(({ method }) => {
      if (method !== 'scan') return {}
      if (!answer) throw new Error('scan canceled')
      return answer()
    })
    return phone
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a sheet from which something else is opened', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands under the camera and is there again as it was, whatever the camera finds', async ({
    app,
    page,
    today: _today,
    camera,
  }) => {
    await page.tap('Add')
    await page.tap('Drink')
    await page.tap('Coffee')
    const asked = page.sheet()
    expect(asked).toContain('Coffee')
    const phone = camera()
    const opens = vi.spyOn(window.history, 'pushState')
    await page.tap('Scan')
    expect(phone.methods()).toEqual(['scan'])
    expect(opens, 'no page lies between the camera and the sheet').not.toHaveBeenCalled()
    expect(page.sheet()).toBe(asked)

    camera(() => ({ wantsToType: true }))
    await page.tap('Scan')
    expect(document.location.pathname).toBe('/scan')
    expect(page.sheet(), 'the sheet stays behind').toBe('')
    await page.back()
    expect(page.sheet(), 'and is there again').toBe(asked)

    camera(() => ({ barcodes: [{ rawValue: '5449000000996', format: 'EAN_13' }] }))
    await page.tap('Scan')
    expect(page.sheet()).toContain('Cola')
    await page.tap('Close')
    expect(page.sheet(), 'also from what was found').toBe(asked)
    await page.tap('Scan')
    await page.tap('Add')
    expect(await linesOf(app)).toEqual([expect.stringContaining('Cola')])
    expect([document.location.pathname, page.sheet()], 'what is done leaves nothing open').toEqual(['/', ''])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is there again after a page, with what was typed, and what lies on top closes first', async ({ app, page }) => {
    await planned(app)
    network({ '': 'offline' })
    await app.stored(plain('oats', 'Oats', 380))
    await page.open('/library')
    await page.tap('Add')
    await page.type('Search foods', 'oats')
    await vi.waitFor(() => expect(page.has('Oats')).toBe(true))
    await page.tap('Oats')
    await page.type('Amount', '45')
    await page.tap('About this food')
    const asked = page.sheet()
    await page.tap('Copy to my foods')
    expect(page.value('Name')).toBe('Oats')
    await page.back()
    expect(page.sheet()).toBe(asked)
    expect(page.value('Amount')).toBe('45')
    await page.back()
    expect(page.value('Search foods'), 'the list under it').toBe('oats')
    await page.back()
    expect(page.value('Search foods')).toBe('')
    await page.back()
    expect([document.location.pathname, page.sheet()]).toEqual(['/library', ''])
  })
})
