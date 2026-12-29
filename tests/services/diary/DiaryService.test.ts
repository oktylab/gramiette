import { describe, expect } from 'vitest'
import { days } from '@/contracts/days'
import { diary, type DiaryDay } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { profile } from '@/contracts/profile'
import type { Sent } from '@/core/endpoint'
import type { NormalizedFood } from '@/domain/food'
import { record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

type Logged = Sent<typeof diaryEntries.add>['body']

/**
 * `date`; `chickpeas`, and `kefir` that says no word about fibre: foods; `slice`: a quick entry of 410 kcal;
 * `theDay()`: what the app then says of the date; `ate(mealSlot, amount, unit, what)`: adds a quick entry;
 * `ateFood(mealSlot, amount, unit, food)`: adds a food of the catalogue; `drank(amount, unit, name, nutrients)`: adds a
 * drink with that in 100 ml; `water`: the nutrients of it
 */
const it = base
  .extend('date', '2026-06-09')
  .extend(
    'chickpeas',
    record({ name: 'Chickpeas', nutrients: { energy: 120, protein: 8, carbohydrate: 16, fat: 2.5, fibre: 7 } }),
  )
  .extend('kefir', record({ name: 'Kefir', basisUnit: 'ml', nutrients: { energy: 50, protein: 3, fat: 1.5 } }))
  .extend('slice', { name: 'Slice from the bakery', nutrients: { energy: 410 } })
  .extend('water', { energy: 0, protein: 0, carbohydrate: 0, fat: 0, fibre: 0 })
  .extend(
    'theDay',
    ({ app, date }) =>
      (): Promise<DiaryDay> =>
        app.ask(diary.day, { params: { date } }),
  )
  .extend(
    'ate',
    ({ app, date }) =>
      async (mealSlot: string, amount: number, unit: string, what: Partial<Logged>): Promise<void> => {
        await app.ask(diaryEntries.add, { body: { date, mealSlot, amount, unit, ...what } })
      },
  )
  .extend(
    'ateFood',
    ({ ate }) =>
      async (mealSlot: string, amount: number, unit: string, food: NormalizedFood): Promise<void> => {
        const [foodId] = await stored(food)
        await ate(mealSlot, amount, unit, { foodId })
      },
  )
  .extend(
    'drank',
    ({ ate }) =>
      (amount: number, unit: string, name: string, nutrients: Record<string, number>): Promise<void> => {
        // as the form for drinks sends it: no food of the catalogue, but all that is in 100 ml
        const servings = [{ id: 'mug', label: 'mug', quantity: 300, unit: 'ml' as const }]
        const snapshot = { name, nutrients, source: 'drink', basisUnit: 'ml' as const, servings }
        return ate('drinks', amount, unit, { sourceKind: 'drink', snapshot })
      },
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has its meals, its drinks and its sums before anything is in it', async ({ date, theDay }) => {
    const { meals, drinks, totals, ...rest } = await theDay()

    const zero = { totals: {}, flags: {}, missing: {}, count: 0 }
    const names = ['Breakfast', 'Lunch', 'Dinner', 'Snacks']
    expect(meals).toEqual(names.map((name) => ({ id: name.toLowerCase(), name, entries: [], subtotal: zero })))
    expect(drinks).toEqual({ ml: 0, mealMl: 0, entries: [], subtotal: zero })
    expect(totals).toEqual(zero)
    const day = { note: null, status: null, tags: [] }
    expect(rest).toEqual({ date, day })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('still has a meal that was taken out of the settings since, under its id', async ({ app, slice, theDay, ate }) => {
    await ate('snacks', 1, 'serving', { custom: slice })
    await app.ask(profile.change, { body: { settings: { mealSlots: [{ id: 'lunch', name: 'Midday' }] } } })
    const { meals } = await theDay()
    expect(meals.map(({ id, name, subtotal }) => [id, name, subtotal.totals])).toEqual([
      ['lunch', 'Midday', {}],
      ['snacks', 'snacks', { energy: 410 }],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is no day when the calendar does not have it', async ({ app }) => {
    for (const wrong of ['2026-06-31', 'tuesday']) {
      expect(await app.refusal(diary.day, { params: { date: wrong } })).toBe('invalid_date')
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('carries what its person wrote about it', async ({ app, date, theDay }) => {
    const body: DiaryDay['day'] = { note: 'Long hike', status: 'complete', tags: ['hardTraining'] }
    await app.ask(days.save, { params: { date }, body })
    expect((await theDay()).day).toEqual(body)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('sums every meal and all of them, and tells of how many entries a nutrient is not known', async ({
    chickpeas,
    kefir,
    slice,
    theDay,
    ate,
    ateFood,
  }) => {
    await ateFood('dinner', 250, 'g', chickpeas)
    await ateFood('dinner', 2, 'dl', kefir)
    await ate('snacks', 1, 'serving', { custom: slice })
    const { meals, totals } = await theDay()

    // 2.5 x 120 + 2 x 50, 2.5 x 8 + 2 x 3, 2.5 x 2.5 + 2 x 1.5, and 2.5 x 7 of the chickpeas alone
    const dinner = { energy: 400, protein: 26, fat: 9.25, fibre: 17.5 }
    expect(meals.map(({ id, entries }) => [id, entries.map(({ name }) => name)])).toEqual([
      ['breakfast', []],
      ['lunch', []],
      ['dinner', ['Chickpeas', 'Kefir']],
      ['snacks', ['Slice from the bakery']],
    ])
    expect(meals[2]?.subtotal).toMatchObject({ count: 2, totals: dinner, missing: { fibre: 1 } })
    expect(totals).toMatchObject({
      count: 3,
      totals: { ...dinner, energy: 810 },
      missing: { protein: 1, fat: 1, fibre: 2 },
      flags: { protein: 'partial', fat: 'partial', fibre: 'partial' },
    })
    expect(totals.flags).not.toHaveProperty('energy')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows the photo a food has now, else a drawing of its kind', async ({
    chickpeas,
    kefir,
    slice,
    theDay,
    ate,
    ateFood,
  }) => {
    const photo = { imageUrl: 'https://images.openfoodfacts.org/kefir.jpg', imageLicense: 'CC-BY-SA-3.0' }
    const noPhoto = { imageUrl: null, imageLicense: null }
    await ateFood('breakfast', 100, 'ml', record({ ...kefir, source: 'off', icon: 'milk', ...photo }))
    await ateFood('breakfast', 100, 'g', record({ ...chickpeas, icon: 'bean' }))
    await ate('breakfast', 1, 'serving', { custom: { ...slice, name: 'Rye bread' } })
    await ateFood('drinks', 100, 'ml', record({ ...kefir, source: 'off', icon: 'milk', ...photo }))

    const { meals, drinks } = await theDay()

    expect(meals[0]?.entries).toMatchObject([
      { name: 'Kefir', icon: 'milk', ...photo },
      { name: 'Chickpeas', icon: 'bean', ...noPhoto },
      // nothing but its name says what it is
      { name: 'Rye bread', icon: 'bread', ...noPhoto },
    ])
    expect(drinks.entries).toMatchObject([{ name: 'Kefir', icon: 'milk', ...photo }])
  })
})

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
    // 2.5 x 44 + 2 x 80, 2.5 x 8.4, 2 x 10
    expect(drinks.subtotal.totals).toMatchObject({ energy: 270, sugars: 21, alcohol: 20 })
    expect(totals).toEqual(drinks.subtotal)
    // the wine is no water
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
    // three that are listed per 100 g: the name tells the first, the can the second, nothing the third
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
    // 200 of kefir, 330 of lemonade and two cans of 250; and the 400 of water
    expect(drinks).toMatchObject({ mealMl: 1030, ml: 1430 })
    expect(drinks.entries).toHaveLength(1)
  })
})
