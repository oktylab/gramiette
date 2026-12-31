import { describe, expect } from 'vitest'
import { history } from '@/shared/schemas/diary/history'
import { type DayInfo, type DayInput, days } from '@/shared/schemas/diary/days'
import { diary, type DiaryDay } from '@/shared/schemas/diary/diary'
import { profile } from '@/shared/schemas/profile/profile'
import { rings } from '@/shared/schemas/diary/rings'
import { record } from '../../plugins/builders/foods'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import type { Sent } from '@/shared/core/endpoint'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Logged = Sent<typeof diaryEntries.add>['body']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('date', '2026-06-09')
  .extend(
    'chickpeas',
    record({ name: 'Chickpeas', nutrients: { energy: 120, protein: 8, carbohydrate: 16, fat: 2.5, fibre: 7 } }),
  )
  .extend('kefir', record({ name: 'Kefir', basisUnit: 'ml', nutrients: { energy: 50, protein: 3, fat: 1.5 } }))
  .extend(
    'theDay',
    ({ app, date }) =>
      (): Promise<DiaryDay> =>
        app.ask(diary.get, { params: { date } }),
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a person says about a day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is kept as it is said, bit by bit, until nothing is left to say', async ({ app, date }) => {
    const says = async (body: DayInput, on = date): Promise<DayInfo> =>
      (await app.ask(days.change, { params: { date: on }, body })).item
    const nothing = { status: null, tags: [], note: null }
    expect(await app.ask(days.get, { params: { date } })).toEqual({ item: nothing })

    expect(await says({ note: '  Dinner out  ' })).toEqual({ ...nothing, note: 'Dinner out' })
    expect(await says({ status: 'partial' })).toEqual({ status: 'partial', tags: [], note: 'Dinner out' })
    const { tags } = await says({ tags: ['travel', 'salty', 'lifeChange', 'salty'] })
    expect(tags, 'each tag once, in the order of the list').toEqual(['salty', 'travel', 'lifeChange'])
    const said = await says({})
    expect(await app.ask(days.get, { params: { date } }), 'nothing sent changes nothing').toEqual({ item: said })
    expect((await app.ask(diary.get, { params: { date } })).day, 'the diary has it too').toEqual(said)
    expect(await says({ note: 'x'.repeat(1000) })).toMatchObject({ note: 'x'.repeat(1000) })

    for (const other of ['2026-06-30', '2026-06-01', '2026-05-31', '2026-07-01']) await says({ status: 'fast' }, other)
    const june = { query: { from: '2026-06-01', to: '2026-06-30' } }
    const listed = async (): Promise<string[]> => (await app.ask(days.list, june)).items.map((day) => day.date)
    expect(await listed(), 'both ends included, the oldest first').toEqual(['2026-06-01', date, '2026-06-30'])

    for (const time of ['once', 'twice'])
      expect(await says({ status: null, tags: [], note: '' }), time).toEqual(nothing)
    expect(await listed()).toEqual(['2026-06-01', '2026-06-30'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused when it cannot be', async ({ app, date }) => {
    const wrong = {
      'a note too long': { note: 'x'.repeat(1001) },
      'a tag nobody knows': { tags: ['holiday'] },
      'a status nobody knows': { status: 'done' },
      'a field nobody knows': { mood: 'good' },
    }
    for (const [what, body] of Object.entries(wrong))
      expect.soft(await app.refusal(days.change, { params: { date }, body }), what).toBe('invalid_input')
    for (const none of ['soon', '2026-02-30']) {
      expect
        .soft(await app.refusal(days.change, { params: { date: none }, body: { note: 'x' } }), `change ${none}`)
        .toBe('invalid_input')
      expect.soft(await app.refusal(days.get, { params: { date: none } }), `its note, ${none}`).toBe('invalid_input')
      expect
        .soft(await app.refusal(diary.get, { params: { date: none } }), `what was eaten, ${none}`)
        .toBe('invalid_date')
    }
    const backwards = { query: { from: '2026-10-02', to: '2026-10-01' } }
    expect.soft(await app.refusal(days.list, backwards)).toBe('invalid_range')
    expect.soft(await app.refusal(rings.list, backwards)).toBe('invalid_range')
    expect.soft(await app.refusal(history.get, backwards)).toBe('invalid_range')
    const long = { query: { from: '2019-01-01', to: '2026-01-02' } }
    expect
      .soft(await app.refusal(rings.list, { query: { ...long.query, from: '2024-01-01' } }), 'over two years')
      .toBe('invalid_range')
    expect.soft(await app.refusal(history.get, long), 'over seven years').toBe('invalid_range')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a day of the diary', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('adds up each meal, its drinks and all of it, and says what is not known', async ({
    app,
    date,
    chickpeas,
    kefir,
    theDay,
    ate,
    ateFood,
  }) => {
    const zero = { totals: {}, flags: {}, missing: {}, count: 0 }
    const names = ['Breakfast', 'Lunch', 'Dinner', 'Snacks']
    expect(await theDay(), 'before anything is in it').toEqual({
      date,
      day: { note: null, status: null, tags: [] },
      meals: names.map((name) => ({ id: name.toLowerCase(), name, entries: [], subtotal: zero })),
      drinks: { ml: 0, mealMl: 0, entries: [], subtotal: zero },
      totals: zero,
    })

    const photo = { imageUrl: 'https://images.openfoodfacts.org/kefir.jpg', imageLicense: 'CC-BY-SA-3.0' }
    await ateFood('dinner', 250, 'g', record({ ...chickpeas, icon: 'bean' }))
    await ateFood('dinner', 2, 'dl', record({ ...kefir, source: 'off', icon: 'milk', ...photo }))
    await ate('snacks', 1, 'serving', { custom: { name: 'Rye bread', nutrients: { energy: 410 } } })
    const { meals, totals } = await theDay()
    const dinner = { energy: 400, protein: 26, fat: 9.25, fibre: 17.5 }
    expect(meals[2]).toMatchObject({
      id: 'dinner',
      entries: [
        { name: 'Chickpeas', icon: 'bean', imageUrl: null },
        { name: 'Kefir', icon: 'milk', ...photo },
      ],
      subtotal: { count: 2, totals: dinner, missing: { fibre: 1 } },
    })
    expect(meals[3]?.entries, 'a drawing of its kind').toMatchObject([
      { name: 'Rye bread', icon: 'bread', imageUrl: null },
    ])
    expect(totals).toMatchObject({
      count: 3,
      totals: { ...dinner, energy: 810 },
      missing: { protein: 1, fat: 1, fibre: 2 },
      flags: { protein: 'partial', fat: 'partial', fibre: 'partial' },
    })
    expect(totals.flags).not.toHaveProperty('energy')

    await app.ask(profile.change, { body: { settings: { mealSlots: [{ id: 'dinner', name: 'Supper' }] } } })
    const now = (await theDay()).meals.map(({ id, name, subtotal }) => [id, name, subtotal.totals.energy])
    expect(now, 'a meal taken out of the settings stays under its id').toEqual([
      ['dinner', 'Supper', 400],
      ['snacks', 'snacks', 410],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts what was drunk apart from the meals, and as water what is mostly water', async ({
    chickpeas,
    kefir,
    theDay,
    ate,
    ateFood,
  }) => {
    const drank = (amount: number, unit: string, name: string, nutrients: Record<string, number>): Promise<void> => {
      const servings = [{ id: 'mug', label: 'mug', quantity: 300, unit: 'ml' as const }]
      const snapshot = { name, nutrients, source: 'drink', basisUnit: 'ml' as const, servings }
      return ate('drinks', amount, unit, { sourceKind: 'drink', snapshot })
    }
    await drank(1, 'serving:mug', 'Tap water', { energy: 0, protein: 0, carbohydrate: 0, fat: 0, fibre: 0 })
    await drank(25, 'cl', 'Orange juice', { energy: 44, sugars: 8.4 })
    await drank(0.2, 'l', 'White wine', { energy: 80, alcohol: 10 })
    const { meals, drinks, totals } = await theDay()
    expect(meals.flatMap(({ entries }) => entries)).toEqual([])
    expect(drinks.entries.map(({ name, ml }) => `${name}: ${ml}`)).toEqual([
      'Tap water: 300',
      'Orange juice: 250',
      'White wine: 200',
    ])
    expect(drinks.subtotal.totals).toMatchObject({ energy: 270, sugars: 21, alcohol: 20 })
    expect(totals).toEqual(drinks.subtotal)
    expect(totals.missing, 'water makes no sum uncertain').not.toHaveProperty('energy')
    expect([drinks.ml, drinks.mealMl], 'all but the wine').toEqual([550, 0])

    const drinkOf = (name: string, energy: number, more: object = {}): ReturnType<typeof record> =>
      record({ name, nutrients: { energy }, ...more })
    const withMeals: [string, number, string, ReturnType<typeof record>, number][] = [
      ['a drink in ml', 200, 'ml', kefir, 200],
      ['the grams of what its name calls a drink', 330, 'g', drinkOf('Lemonade', 40), 330],
      [
        'the grams of what comes in a can',
        2,
        'serving:can',
        drinkOf('Yuzu Zero', 2, { servings: [{ id: 'can', label: 'can of 250 ml', quantity: 250, unit: 'g' }] }),
        500,
      ],
      ['food', 180, 'g', chickpeas, 0],
      ['alcohol', 150, 'ml', drinkOf('Cider', 45, { nutrients: { energy: 45, alcohol: 4 }, basisUnit: 'ml' }), 0],
      ['1.5 kcal in each ml', 100, 'ml', drinkOf('Shake', 150, { basisUnit: 'ml' }), 100],
      ['more than that', 100, 'ml', drinkOf('Cream', 151, { basisUnit: 'ml' }), 0],
      ['the grams of anything else', 50, 'g', drinkOf('Milk chocolate', 540), 0],
    ]
    let before = 0
    for (const [what, amount, unit, food, ml] of withMeals) {
      await ateFood('lunch', amount, unit, food)
      const { mealMl } = (await theDay()).drinks
      expect.soft(mealMl - before, what).toBe(ml)
      before = mealMl
    }
    await ateFood('drinks', 100, 'ml', drinkOf('Cream', 151, { basisUnit: 'ml' }))
    expect((await theDay()).drinks.ml, 'thick, but entered as a drink').toBe(550 + before + 100)
  })
})
