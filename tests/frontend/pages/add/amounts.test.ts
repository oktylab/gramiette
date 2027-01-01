import { describe, expect } from 'vitest'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { foods } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import { servings } from '@/shared/schemas/foods/servings'
import { linesOf, logged } from '../../../plugins/builders/diaryLines'
import { plain, record } from '../../../plugins/builders/foods'
import { planned } from '../../../plugins/builders/planned'
import { grams } from '../../../plugins/builders/recipes'
import { it } from '../../../plugins/onPages'
import { network } from '../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the amount of a food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes an amount in any unit of the food, and changes the number with the unit', async ({ app, page }) => {
    await planned(app)
    network({ openfoodfacts: 'offline' })
    const cup = { id: 'p1', label: '1 cup', quantity: 80, unit: 'g' } as const
    await app.stored(plain('oats', 'Oats', 380, { density: 0.4, servings: [cup] }))
    await page.open('/add?meal=lunch&q=oats')
    await page.tap('Oats')
    expect(page.value('Amount')).toBe('100')
    await page.type('Amount', '160')
    await page.tap('g')
    await page.tap('1 cup (80 g)')
    expect(page.value('Amount'), '160 g are two cups').toBe('2')
    expect(page.sheet()).toContain('608 kcal 160 g')
    await page.tap('+ Amount')
    expect(page.value('Amount'), 'a cup goes by halves').toBe('2.5')
    await page.tap('cup (80 g)')
    await page.tap('ml')
    expect(page.value('Amount'), '200 g at 0.4 g per millilitre').toBe('500')
    await page.tap('ml')
    await page.tap('kg')
    expect(page.value('Amount')).toBe('0.2')
    await page.tap('+ Amount')
    expect(page.value('Amount')).toBe('0.3')
    await page.tap('kg')
    await page.tap('g')
    await page.tap('+ Amount', '+ Amount', '+ Amount')
    expect(page.value('Amount'), 'and grams by tens, for each of three quick taps').toBe('330')
    await page.tap('Add to Lunch')
    expect(await linesOf(app)).toEqual(['lunch: Oats 330 g, 1254'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps an amount as a portion of their own, offers it for this food, and forgets it', async ({ app, page }) => {
    await planned(app)
    network({ openfoodfacts: 'offline' })
    await app.stored(plain('oats', 'Oats', 380))
    await page.open('/add?meal=lunch&q=oats')
    await page.tap('Oats')
    await page.type('Amount', '65')
    await page.tap('About this food')
    await page.tap('Save 65 g as a portion')
    await page.type('My bowl', 'Blue bowl')
    await page.tap('Save')
    expect(page.value('Amount')).toBe('1')
    expect(page.sheet()).toContain('247 kcal 65 g')
    await page.type('Amount', '2')
    await page.tap('Amount is a guess')
    await page.tap('Add to Lunch')
    expect(page.row('Oats')).toBe('2 × Blue bowl (130 g) ~494')

    await page.tap('Oats')
    await page.tap('About this food')
    await page.tap('Forget Blue bowl')
    expect(page.value('Amount'), 'the weight stays').toBe('130')
    expect((await app.ask(servings.list, {})).items).toEqual([])
    await page.tap('Save')
    expect(page.row('Oats')).toBe('130 g ~494')
    await page.open('/add?meal=lunch&q=oats')
    await page.tap('Oats')
    expect(page.sheet()).not.toContain('Blue bowl')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offers again what a meal had: its amount, what goes with it, and the recipes of the meal first', async ({
    app,
    page,
  }) => {
    await planned(app)
    network({ openfoodfacts: 'offline' })
    const oats = await app.stored(plain('oats', 'Oats', 380))
    const milk = await app.stored(plain('milk', 'Milk, whole', 60, { basisUnit: 'ml' }))
    for (const day of ['24', '25', '26']) {
      await logged(app, oats, 45, { date: `2026-12-${day}`, mealSlot: 'breakfast' })
      await logged(app, milk, 200, { date: `2026-12-${day}`, mealSlot: 'breakfast', unit: 'ml' })
    }
    await page.open('/add?meal=breakfast')
    await page.tap('Add Oats')
    expect(page.row('Oats')).toBe('45 g 171')
    await page.tap('Add to Breakfast')
    expect(page.sheet(), 'the milk that comes with the oats').toContain('Milk, whole with Oats 120')
    await page.tap(/^Milk, whole with/)
    expect(page.value('Amount')).toBe('200')
    await page.tap('Add to Breakfast')
    expect(await linesOf(app)).toEqual(['breakfast: Oats 45 g, 171', 'breakfast: Milk, whole 200 ml, 120'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has on top the recipes and the foods this meal had before, and then what else was eaten', async ({
    app,
    page,
  }) => {
    await planned(app)
    const [tea, oats] = [await app.stored(plain('tea', 'Tea', 1)), await app.stored(plain('oats', 'Oats', 380))]
    for (const name of ['Porridge', 'Soup', 'New dish'])
      await app.ask(recipes.add, { body: { name, servings: 1, ingredients: [grams(oats, 100)] } })
    const own = (await app.ask(foods.own, {})).items
    const idOf = (name: string): string => own.find((food) => food.name === name)?.id ?? ''
    const portion = { unit: 'serving:portion', date: '2026-12-26' }
    await logged(app, idOf('Porridge'), 1, { ...portion, mealSlot: 'breakfast' })
    for (const day of ['24', '25', '26']) await logged(app, tea, 200, { mealSlot: 'breakfast', date: `2026-12-${day}` })
    await logged(app, idOf('Soup'), 1, { ...portion, mealSlot: 'dinner' })
    for (let nth = 1; nth <= 4; nth++)
      await logged(app, await app.stored(plain(`f${nth}`, `Food ${nth}`, 100)), 10, { date: '2026-12-27' })
    await logged(app, oats, 50, { date: '2026-12-27' })
    await page.open('/add?meal=breakfast')
    expect(page.sheet(), 'the recipe of this meal, three foods, the other recipes, the rest').toContain(
      'Porridge 1 portion 380 Tea 200 g 2 Oats 50 g 190 Food 4 10 g 10 ' +
        'New dish 1 portion 380 Soup 1 portion 380 Food 3 10 g 10 Food 2 10 g 10 Food 1 10 g 10',
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('warns of the worst that is wrong with the numbers of a food, and says who they are from', async ({
    app,
    page,
  }) => {
    await planned(app)
    network({ openfoodfacts: 'offline' })
    const can = { source: 'off', basisUnit: 'ml', packageQuantity: 330, packageUnit: 'ml' } as const
    await app.stored(record({ name: 'Cola', nutrients: { energy: 42 }, ...can, barcode: '5449000000996' }))
    await app.stored(record({ name: 'Colada', nutrients: { energy: 90 }, qualityFlags: ['energy_inconsistent'] }))
    const both = record({ name: 'Colza', qualityFlags: ['energy_inconsistent', 'implausible'] })
    await app.stored({ ...both, source: 'ciqual', nutrients: { energy: 9000 } })
    await app.stored(record({ name: 'Colby', nutrients: {}, qualityFlags: ['implausible'] }))
    const said: string[] = []
    for (const name of ['Cola', 'Colada', 'Colza', 'Colby']) {
      await page.open(`/add?meal=lunch&q=${name}`)
      if (!page.has(name)) await page.tap('Products')
      await page.tap(name)
      said.push(page.sheet().split(' kcal ')[0] ?? '')
      await page.tap('Back')
    }
    expect(said, 'and a can is drunk whole').toEqual([
      'Cola Open Food Facts 330 ml 330 ml 100 ml 139',
      'Colada USDA FoodData Central Energy and macros do not match Fix 100 g 100 g 90',
      'Colza Anses-Ciqual These values look wrong Fix 100 g 100 g 9,000',
      'Colby USDA FoodData Central No nutrition values Fix 100 g 100 g ?',
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says of every food what somebody who avoids milk and peanuts must know', async ({ app, page }) => {
    await planned(app, { settings: { allergens: ['milk', 'peanuts'] } })
    network({ openfoodfacts: 'offline' })
    const foodOf = (name: string, scores: NonNullable<NormalizedFood['scores']>): NormalizedFood =>
      record({ name, nutrients: { energy: 500 }, scores })
    await app.stored(foodOf('Fudge', { allergens: ['milk'], traces: ['peanuts'] }))
    await app.stored(foodOf('Fig bar', { allergens: ['nuts'], traces: ['peanuts'] }))
    await app.stored(foodOf('Figs', { allergens: ['nuts'] }))
    await app.stored(foodOf('Fish paste', { allergens: ['sth-new'] }))
    await app.stored(foodOf('Fine cocoa', {}))
    const said: string[] = []
    for (const name of ['Fudge', 'Fig bar', 'Figs', 'Fish paste', 'Fine cocoa']) {
      await page.open(`/add?meal=lunch&q=${name}`)
      await page.tap(name)
      said.push(page.sheet().split(' 100 g ')[0] ?? '')
    }
    expect(said).toEqual([
      'Fudge USDA FoodData Central Contains milk',
      'Fig bar USDA FoodData Central May contain peanuts',
      'Figs USDA FoodData Central',
      'Fish paste USDA FoodData Central May contain something else: sth new',
      'Fine cocoa USDA FoodData Central Allergens not stated',
    ])
  })
})
