import { describe, expect } from 'vitest'
import { record } from '../../plugins/builders/foods'
import { it as base } from './DiaryService.it'

const it = base
  .extend('water', { energy: 0, protein: 0, carbohydrate: 0, fat: 0, fibre: 0 })
  .extend(
    'drank',
    ({ ate }) =>
      (amount: number, unit: string, name: string, nutrients: Record<string, number>): Promise<void> => {
        const servings = [{ id: 'mug', label: 'mug', quantity: 300, unit: 'ml' as const }]
        const snapshot = { name, nutrients, source: 'drink', basisUnit: 'ml' as const, servings }
        return ate('drinks', amount, unit, { sourceKind: 'drink', snapshot })
      },
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('day, what is drunk', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is no meal, but counts in the sums of the day', async ({ water, theDay, drank }) => {
    await drank(1, 'serving:mug', 'Tap water', water)
    await drank(25, 'cl', 'Orange juice', { energy: 44, sugars: 8.4 })
    await drank(0.2, 'l', 'White wine', { energy: 80, alcohol: 10 })

    const { meals, drinks, totals } = await theDay()

    expect(meals.flatMap(({ entries }) => entries)).toEqual([])
    expect(drinks.entries.map(({ name, ml }) => ({ name, ml }))).toEqual([
      { name: 'Tap water', ml: 300 },
      { name: 'Orange juice', ml: 250 },
      { name: 'White wine', ml: 200 },
    ])
    expect(drinks.subtotal.totals).toMatchObject({ energy: 270, sugars: 21, alcohol: 20 })
    expect(totals).toEqual(drinks.subtotal)
    expect([drinks.ml, drinks.mealMl]).toEqual([550, 0])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('makes no sum uncertain when it is water', async ({ chickpeas, water, theDay, ateFood, drank }) => {
    await ateFood('lunch', 100, 'g', chickpeas)
    await drank(1, 'l', 'Tap water', water)

    const { totals } = await theDay()
    expect(totals.totals).toMatchObject(chickpeas.nutrients)
    expect(totals.flags).toEqual({})
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts as water with a meal too, where food, alcohol and anything thick do not', async ({
    chickpeas,
    kefir,
    theDay,
    ateFood,
  }) => {
    const cans = [{ id: 'can', label: 'can of 250 ml', quantity: 250, unit: 'g' as const }]
    await ateFood('drinks', 400, 'ml', record({ name: 'Mineral water', basisUnit: 'ml', nutrients: { energy: 0 } }))
    await ateFood('lunch', 200, 'ml', kefir)
    await ateFood('lunch', 330, 'g', record({ name: 'Lemonade', nutrients: { energy: 40 } }))
    await ateFood('snacks', 2, 'serving:can', record({ name: 'Yuzu Zero', nutrients: { energy: 2 }, servings: cans }))
    await ateFood('lunch', 180, 'g', chickpeas)
    await ateFood(
      'dinner',
      150,
      'ml',
      record({ name: 'Cider', nutrients: { energy: 45, alcohol: 4 }, basisUnit: 'ml' }),
    )
    await ateFood('dinner', 20, 'ml', record({ name: 'Walnut oil', nutrients: { energy: 820 }, basisUnit: 'ml' }))
    await ateFood('snacks', 50, 'g', record({ name: 'Milk chocolate', nutrients: { energy: 540 } }))

    const { drinks } = await theDay()
    expect(drinks).toMatchObject({ mealMl: 1030, ml: 1430 })
    expect(drinks.entries).toHaveLength(1)
  })
})
