import { describe, expect } from 'vitest'
import { favourites } from '@/shared/schemas/foods/favourites'
import { foods } from '@/shared/schemas/foods/foods'
import { linesOf } from '../../../plugins/builders/diaryLines'
import { plain } from '../../../plugins/builders/foods'
import { planned } from '../../../plugins/builders/planned'
import { network } from '../../../plugins/stubs/network'
import { it } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the foods of a person', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('types a food from its label per portion, and changing it later leaves the day alone', async ({ app, page }) => {
    await planned(app)
    await page.open('/contribute?meal=dinner')
    await page.tap('Add a name')
    await page.type('Name', 'Crème bar')
    expect(page.text(), 'nothing is counted where nothing is typed').toContain('More nutrients Starch')
    await page.tap('Add the calories')
    await page.tap('Per 100 g')
    await page.tap('Per portion')
    await page.type('Energy, kcal', '160')
    await page.type('Salt, g', '1')
    await page.tap('Weigh a portion')
    expect((await app.ask(foods.own, {})).items, 'a portion without a weight says nothing').toEqual([])
    await page.type('Weight of a portion, g', '40')
    await page.tap('Portion and pack')
    await page.type('Portion name', '1 bar')
    await page.type('Whole pack, g', '200')
    await page.tap('Save')
    expect(page.sheet(), '160 kcal in 40 g').toContain('160 kcal 40 g')
    expect(page.sheet(), 'one gram of salt is 400 mg of sodium').toContain('Sodium 400 mg')
    expect(page.sheet(), 'what was left empty is not zero').toContain('Protein Not stated')
    await page.tap('Add')
    expect(page.row('Crème bar')).toBe('1 bar (40 g) 160')
    const [bar] = (await app.ask(foods.own, {})).items
    expect(bar).toMatchObject({
      basisUnit: 'g',
      nutrients: { energy: 400, sodium: 1000 },
      packageQuantity: 200,
    })

    await page.open('/library')
    await page.type('Search', 'creme')
    expect(page.row('Crème bar'), 'found without its accent').toBe('1 bar 160')
    await page.type('Search', 'soup')
    expect(page.text()).toContain('Nothing found')
    await page.type('Search', '')
    await page.tap('Crème bar')
    await page.tap('More')
    await page.tap('Edit')
    expect(page.value('Energy, kcal'), 'per 100 g, as every food is kept').toBe('400')
    expect(page.value('Salt, g')).toBe('2.5')
    await page.type('Energy, kcal', '500')
    await page.type('Fat, g', '0')
    await page.tap('Save')
    expect(page.row('Crème bar')).toBe('1 bar 200')
    expect(await linesOf(app), 'what was eaten stays as it was').toEqual([
      expect.stringMatching(/^dinner: Crème bar .*, 160$/),
    ])
    await page.open('/add?meal=dinner')
    expect(page.row('Crème bar'), 'and the next time counts with the new number').toBe('1 bar 200')
    const [changed] = (await app.ask(foods.own, {})).items
    expect(changed?.nutrients, 'zero was typed, so it is known').toEqual({ energy: 500, sodium: 1000, fat: 0 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes to the next field with Enter, and keeps what a changed food had and nobody typed over', async ({
    app,
    page,
  }) => {
    await planned(app)
    network({ openfoodfacts: 'offline' })
    const nutrients = { energy: 60, protein: 3, sugars: 5, vitamin_d: 1 }
    const { item } = await app.ask(foods.add, {
      body: {
        ...{ name: 'Oat drink', basisUnit: 'ml', density: 1.03, ingredientsText: 'Water, oats', nutrients },
        ...{ nutrientFlags: { protein: 'estimated', sugars: 'estimated' }, icon: 'milk' },
        servings: [
          { label: 'glass', quantity: 200, unit: 'ml' },
          { label: 'cup', quantity: 100, unit: 'ml' },
        ],
      },
    })
    await page.open('/library')
    await page.tap('Oat drink')
    await page.tap('More')
    await page.tap('Edit')
    await page.type('Energy, kcal', '46{Enter}')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Fat, g')
    await page.type('Protein, g', '1')
    await page.tap('Save')
    const { item: changed } = await app.ask(foods.get, { params: { id: item.id } })
    expect(changed).toMatchObject({ density: 1.03, ingredientsText: 'Water, oats', icon: 'milk' })
    expect(changed.nutrients).toEqual({ energy: 46, protein: 1, sugars: 5, vitamin_d: 1 })
    expect(changed.nutrientFlags, 'what was typed is no guess any more').toEqual({ sugars: 'estimated' })
    expect(changed.servings.map(({ label }) => label)).toEqual(['glass', 'cup'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('makes a food of their own from one of a table, which leaves the table as it is', async ({ app, page }) => {
    await planned(app)
    network({ openfoodfacts: 'offline' })
    await app.stored(plain('oats', 'Oats', 380, { nutrients: { energy: 380, protein: 13 } }))
    await page.open('/add?meal=lunch&q=oats')
    await page.tap('Oats')
    await page.tap('About this food')
    await page.tap('Copy to my foods')
    expect(page.value('Energy, kcal')).toBe('380')
    await page.type('Name', 'My oats')
    await page.tap('Save')
    expect((await app.ask(foods.own, {})).items).toMatchObject([{ name: 'My oats', nutrients: { energy: 380 } }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists the starred foods first, and copies, deletes and brings back one of their own', async ({ app, page }) => {
    await planned(app)
    const own = (name: string, kcal: number, brand?: string): Promise<unknown> =>
      app.ask(foods.add, { body: { name, brand, basisUnit: 'g', nutrients: { energy: kcal } } })
    await own('Soup', 40)
    await own('Bread', 250, 'Mäusli')
    const figs = await app.stored(plain('figs', 'Figs', 74))
    await page.open('/library')
    const shown = (): string[] => ['Bread', 'Figs', 'Soup'].filter((name) => page.has(name))
    expect(shown()).toEqual(['Bread', 'Soup'])

    await page.swipe('Soup', -100)
    await app.ask(favourites.save, { params: { id: figs } })
    await page.open('/you')
    await page.open('/library')
    expect(page.text()).toMatch(/Soup.*Bread/)

    await page.type('Search', 'mausli')
    expect(shown(), 'found by its brand').toEqual(['Bread'])
    await page.type('Search', '')
    await page.tap('Bread')
    await page.tap('More')
    await page.tap('Duplicate')
    expect(page.value('Name')).toBe('Bread')
    await page.type('Name', 'Dark bread')
    await page.tap('Save')
    await page.tap('Close')
    expect(page.row('Dark bread')).toBe('Mäusli, 100 g 250')

    await page.tap('Bread')
    await page.tap('More')
    await page.tap('Delete')
    expect(page.text()).toContain('Bread Deleted Undo')
    expect(page.has('Bread')).toBe(false)
    await page.tap('Undo')
    expect(page.row('Bread')).toBe('Mäusli, 100 g 250')
  })
})
