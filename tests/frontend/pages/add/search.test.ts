import { describe, expect, vi } from 'vitest'
import { favourites } from '@/shared/schemas/foods/favourites'
import { recordedHits } from '../../../plugins/builders/offProducts'
import { plain, record } from '../../../plugins/builders/foods'
import { planned } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'
import { noRoomLeft } from '../../../plugins/phoneTrouble'
import { network } from '../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the search of Add food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds foods in the tables, products online and what is their own, and narrows them down', async ({
    app,
    page,
  }) => {
    await planned(app, { settings: { allergens: ['milk'] } })
    const bread = { category: 'bakery', nutrients: { energy: 250, protein: 8 }, scores: { allergens: ['milk'] } }
    await app.stored(record({ name: 'Milk bread', ...bread }))
    await app.stored(plain('w', 'Milk, whole', 60, { category: 'dairy', basisUnit: 'ml' }))
    await app.stored(plain('j', 'Milk jam', 300, { category: 'Grandmother' }))
    network({
      'https://search.': { body: recordedHits('off-search-milk.json') },
      openfoodfacts: { status: 404 },
    })
    await page.open('/add?meal=lunch&q=milk')
    expect(page.isOn('Foods')).toBe(true)
    expect(page.sheet()).toContain('Milk, whole 100 ml 60 Milk jam 100 g 300 Milk bread 100 g 250')

    await page.tap('Filters')
    await page.tap('Without my allergens')
    await page.tap('Back')
    expect(page.sheet(), 'the bread is made with milk').not.toContain('Milk bread')
    await page.tap('Filters')
    await page.tap('Category')
    expect(page.sheet(), 'the categories there are, in words').toContain(
      'Category All Grandmother Bread and pastries Dairy and eggs',
    )
    await page.tap('Bread and pastries')
    await page.tap('Back')
    expect(page.text()).toContain('No results for milk')
    await page.tap('Filters')
    await page.tap('Clear')
    await page.tap('Back')
    expect(page.sheet()).toContain('Milk bread')

    await page.tap('Products')
    expect(page.row(/^Milk Skimmed/), 'sold in Spain').toBe('Lidl, 100 ml 34')
    expect(page.row(/^The Ibex Milk Stout/)).toBe('ZooBrew Brasserie Animale, 330 ml No calories given ?')
    await page.tap('Mine')
    expect(page.sheet()).toContain('No results for milk New food Quick entry')
    await page.tap('Clear')
    expect(page.sheet()).toContain('Recent')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows twenty at a time, and the others with a tap', async ({ app, page }) => {
    await planned(app)
    network({ openfoodfacts: 'offline' })
    const names = Array.from({ length: 45 }, (_, n) => `Soup ${n + 10}`)
    for (const name of names) await app.stored(plain(name, name, 50))
    const shown = (): string[] => [...new Set(page.sheet().match(/Soup \d+/g))].sort()
    await page.open('/add?meal=lunch&q=soup')
    expect(shown()).toHaveLength(20)
    await page.tap('Show more')
    expect(shown()).toHaveLength(40)
    await page.tap('Show more')
    expect(shown()).toEqual(names)
    expect(page.has('Show more')).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says that a search finds nothing or that nobody answers, and tries again when it is told to', async ({
    app,
    page,
  }) => {
    await planned(app)
    network({ openfoodfacts: 'offline' })
    await page.open('/add?meal=dinner&q=skyr')
    expect(page.sheet()).toContain('No results for skyr New food Quick entry')
    await page.tap('Products')
    expect(page.sheet()).toContain('The service is not answering Try again')
    network({ 'https://search.': { body: { hits: [] } }, openfoodfacts: { body: { products: [], count: 0 } } })
    await page.tap('Try again')
    expect(page.sheet(), 'now it is known').toContain('No results for skyr')
    await page.tap('New food')
    expect(page.value('Name'), 'what was searched is the name').toBe('skyr')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stars a food at once, and offers the last searches again', async ({ app, page }) => {
    await planned(app)
    network({ openfoodfacts: 'offline' })
    await app.stored(plain('oats', 'Oats', 380))
    await page.open('/')
    await page.tap('Add to Lunch')
    await page.type('Search foods', 'oats')
    await vi.waitFor(() => expect(page.has('Oats')).toBe(true))
    await page.swipe('Oats', -100)
    expect((await app.ask(favourites.list, {})).items).toHaveLength(1)
    await page.tap('Oats')
    expect(page.isOn('Favourite')).toBe(true)
    await page.tap('Favourite')
    expect(page.isOn('Favourite')).toBe(false)
    expect((await app.ask(favourites.list, {})).items).toEqual([])
    await page.tap('Back')

    await page.type('Search foods', '')
    await page.tap('oats')
    expect(page.value('Search foods')).toBe('oats')
    expect(page.has('Oats')).toBe(true)

    await noRoomLeft()
    await page.tap('Oats')
    await page.tap('Favourite')
    expect(page.isOn('Favourite'), 'a star that is not kept is not shown').toBe(false)
    expect(page.text()).toContain('Something went wrong')
  })
})
