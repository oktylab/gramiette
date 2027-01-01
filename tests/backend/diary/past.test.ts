import { describe, expect } from 'vitest'
import { type AverageMeal, type Companion, diary } from '@/shared/schemas/diary/diary'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { loggedFoods } from '@/shared/schemas/diary/loggedFoods'
import { favourites } from '@/shared/schemas/foods/favourites'
import { foods } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import { servings } from '@/shared/schemas/foods/servings'
import { profile } from '@/shared/schemas/profile/profile'
import { targets } from '@/shared/schemas/energy/targets'
import type { NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { addDays } from '@/shared/utils/days'
import { plain } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('today', '2026-06-20')
  .extend('shelf', async ({ app: _app }) => {
    const picture = { source: 'off', imageUrl: 'https://images.openfoodfacts.org/milk.jpg', icon: 'milk' } as const
    const shelf = [
      plain('d', 'Dates', 300),
      plain('m', 'Milk', 60, picture),
      plain('s', 'Soup', 80),
      plain('p', 'Pear', 57),
    ]
    const [dates = '', milk = '', soup = '', pear = ''] = await stored(...shelf)
    return { dates, milk, soup, pear }
  })
  .extend(
    'ate',
    ({ app, today, shelf }) =>
      async (
        food: keyof typeof shelf,
        daysAgo: number,
        mealSlot = 'snacks',
        amount = 30,
        unit = 'g',
      ): Promise<void> => {
        const body = { date: addDays(today, -daysAgo), mealSlot, foodId: shelf[food], amount, unit }
        await app.ask(diaryEntries.add, { body })
      },
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what was logged before', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is offered again: the last, the most frequent, and the amounts it was logged with', async ({
    app,
    today,
    shelf,
    ate,
  }) => {
    const often = async (day = today, meal?: string): Promise<string[]> => {
      const { items } = await app.ask(loggedFoods.frequent, { query: { today: day, meal } })
      return items.map(({ name, times }) => `${times} x ${name}`)
    }
    const amounts = async (): Promise<string[]> => {
      const { items } = await app.ask(loggedFoods.amounts, { params: { id: shelf.dates } })
      return items.map(({ amount, unit, times }) => `${times} x ${amount} ${unit}`)
    }
    const recent = async (): Promise<unknown[]> =>
      (await app.ask(loggedFoods.recent, {})).items.map(({ name, last }) => [name, last?.amount, last?.mealSlot])
    expect([await recent(), await often(), await amounts()], 'before the first entry').toEqual([[], [], []])

    await ate('milk', 3, 'breakfast', 200)
    for (const daysAgo of [0, -1]) await ate('pear', daysAgo)
    for (const daysAgo of [90, 91]) await ate('soup', daysAgo, 'dinner', 350)
    for (const daysAgo of [3, 2]) await ate('milk', daysAgo, 'dinner', 125)
    for (const grams of [25, 50, 25, 50, 25, 15, 35, 45]) await ate('dates', 5, 'snacks', grams)
    expect(await recent(), 'by when it was entered, not by the day it was for').toEqual([
      ['Dates', 45, 'snacks'],
      ['Milk', 125, 'dinner'],
      ['Soup', 350, 'dinner'],
      ['Pear', 30, 'snacks'],
    ])
    expect(await often(), 'twice at least, not planned, not over 90 days ago').toEqual(['8 x Dates', '3 x Milk'])
    expect(await often(addDays(today, -1))).toContain('2 x Soup')
    expect(await often(addDays(today, 1))).toContain('2 x Pear')
    expect(await often(today, 'dinner')).toEqual(['2 x Milk'])
    expect(await often(today, 'lunch')).toEqual([])
    expect(await amounts(), 'of as many times the later one').toEqual(['3 x 25 g', '2 x 50 g', '1 x 45 g', '1 x 35 g'])

    const body = { foodId: shelf.dates, label: 'handful', quantity: 40, unit: 'g' as const }
    const { item: serving } = await app.ask(servings.add, { body })
    for (const _twice of [1, 2]) await ate('dates', 0, 'snacks', 2, `serving:${serving.id}`)
    expect(await amounts()).toContain(`2 x 2 serving:${serving.id}`)
    await app.ask(servings.remove, { params: { id: serving.id } })
    expect(await amounts(), 'only what can be logged again').toEqual(['3 x 25 g', '2 x 50 g', '1 x 45 g', '1 x 35 g'])

    const lists: [string, Promise<string>, string][] = [
      ['no such day', app.refusal(loggedFoods.frequent, { query: { today: '2026-02-29' } }), 'invalid_date'],
      [
        'no such meal',
        app.refusal(loggedFoods.frequent, { query: { today, meal: 'second breakfast' } }),
        'invalid_meal',
      ],
      ['no such food', app.refusal(loggedFoods.amounts, { params: { id: crypto.randomUUID() } }), 'not_found'],
      ['no id', app.refusal(loggedFoods.amounts, { params: { id: 'dates' } }), 'not_found'],
    ]
    for (const [what, refusal, code] of lists) expect.soft(await refusal, what).toBe(code)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows the main meals by their French names, and shares what they leave between the others', async ({
    app,
    today,
  }) => {
    const mealSlots = ['Petit-déjeuner', 'Déjeuner', 'Souper', 'Thé', 'Goûter', 'Tisane', 'Fruit', 'Noix'].map(
      (name, at) => ({ id: `meal-${at}`, name }),
    )
    await app.ask(profile.change, { body: { settings: { mealSlots } } })
    const shares = await Promise.all(
      ['meal-0', 'meal-1', 'meal-2', 'meal-3'].map(
        async (meal) => (await app.ask(diary.average, { params: { date: today }, query: { meal } })).share,
      ),
    )
    expect(shares, 'never less than a twentieth').toEqual([0.25, 0.3, 0.3, 0.05])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is said beside the food wherever it is listed', async ({ app, today, shelf, ate }) => {
    await ate('milk', 3, 'breakfast', 200)
    await ate('milk', 2, 'dinner', 125)
    await ate('dates', 5, 'snacks', 45)
    for (const id of [shelf.dates, shelf.milk]) await app.ask(favourites.save, { params: { id } })
    const found = (await app.ask(foods.list, { query: { q: 'milk' } })).items.find(({ id }) => id === shelf.milk)
    expect(found?.last, 'the search has it too').toMatchObject({ amount: 125, unit: 'g', mealSlot: 'dinner' })
    expect((await app.ask(favourites.list, {})).items.map(({ last }) => last?.mealSlot)).toEqual(
      expect.arrayContaining(['dinner', 'snacks']),
    )
    const dish = { name: 'Porridge', servings: 2, ingredients: [{ foodId: shelf.milk, amount: 80, unit: 'g' }] }
    const { item: recipe } = await app.ask(recipes.add, { body: dish })
    const last = async (): Promise<unknown> => (await app.ask(foods.own, {})).items[0]?.last
    expect(await last()).toBeNull()
    const portion = { date: today, foodId: recipe.id, amount: 1.5, unit: 'serving:portion', mealSlot: 'lunch' }
    await app.ask(diaryEntries.add, { body: { ...portion, sourceKind: 'recipe' } })
    expect(await last(), 'always for one portion').toEqual({ amount: 1, unit: 'serving:portion', mealSlot: 'lunch' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings along what usually comes with it, until both are on the plate', async ({ app, today, shelf, ate }) => {
    const offered = async (date = today): Promise<Companion[]> =>
      (await app.ask(diary.companions, { params: { date } })).lunch ?? []
    const names = async (date = today): Promise<string[]> => (await offered(date)).map(({ name }) => name)
    for (const daysAgo of [90, 60]) for (const food of ['dates', 'milk'] as const) await ate(food, daysAgo, 'lunch', 40)
    await ate('dates', 0, 'lunch')
    expect(await names(), 'twice is not usual').toEqual([])
    for (const food of ['dates', 'milk'] as const) await ate(food, 1, 'lunch', 35)
    const { imageUrl, icon } = { imageUrl: 'https://images.openfoodfacts.org/milk.jpg', icon: 'milk' }
    const milk = { foodId: shelf.milk, name: 'Milk', amount: 35, unit: 'g', energy: 21, with: 'Dates', imageUrl, icon }
    expect(await offered(), 'as it was logged last').toEqual([milk])
    await ate('dates', -1, 'lunch')
    expect(await names(addDays(today, 1)), 'the first time is over 90 days ago').toEqual([])

    await ate('milk', 0, 'lunch')
    expect(await names(), 'both are on the plate').toEqual([])
    for (const date of ['today', '2026-05-32'])
      expect.soft(await app.refusal(diary.companions, { params: { date } }), date).toBe('invalid_date')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('an average meal', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the usual share of a day, until there are three of their own', async ({ app, today }) => {
    const ateOf = async (
      date: string,
      nutrients: NutrientMap,
      mealSlot = 'breakfast',
      more: object = {},
    ): Promise<void> => {
      const body = { date, mealSlot, custom: { name: 'Bowl', nutrients }, amount: 1, unit: 'serving', ...more }
      await app.ask(diaryEntries.add, { body })
    }
    const averageOf = (meal: string): Promise<AverageMeal> =>
      app.ask(diary.average, { params: { date: today }, query: { meal } })
    const adult = { energy: 500, protein: 12.5, carbohydrate: 65, fat: 17.5 }
    const usual = { basis: 'typical', days: 0, share: 0.25, fromTargets: false, nutrients: adult }
    expect(await averageOf('breakfast'), 'a quarter of what an adult needs').toEqual(usual)
    const share = async (meal: string): Promise<number | null> => (await averageOf(meal)).share
    expect([await share('lunch'), await share('dinner'), await share('snacks')]).toEqual([
      0.3,
      0.3,
      expect.closeTo(0.15),
    ])
    const own = { energy: 1800, protein: 120 }
    await app.ask(targets.save, { params: { date: '2026-01-01' }, body: { targets: own } })
    const ofTheirs = { share: 0.3, fromTargets: true, nutrients: { energy: 540, protein: 36 } }
    expect(await averageOf('lunch'), 'of their own target').toEqual({ ...usual, ...ofTheirs })

    await ateOf('2026-06-02', { energy: 320, protein: 12 })
    await ateOf('2026-06-02', { energy: 90, protein: 3, fibre: 4.5 })
    await ateOf('2026-06-05', { energy: 510, protein: 20 })
    await ateOf('2026-06-06', { energy: 0 })
    expect(await averageOf('breakfast'), 'nothing but tea is no breakfast').toMatchObject({ basis: 'typical', days: 2 })
    await ateOf('2026-06-09', { energy: 370, protein: 9.4, fibre: 3, iron: 1.5 })
    const mean = { basis: 'own', days: 3, nutrients: { energy: 430, protein: 14.8, fibre: 2.5, iron: 0.5 } }
    expect(await averageOf('breakfast')).toMatchObject(mean)
    expect((await averageOf('breakfast')).nutrients, 'what is not known is not zero').not.toHaveProperty('fat')

    const feast = { energy: 9000 }
    await ateOf(today, feast)
    await ateOf('2026-06-10', feast, 'lunch')
    await ateOf('2025-12-01', feast)
    const portion = [{ id: 'bowl', label: 'bowl', quantity: 1, unit: 'serving' as const }]
    const snapshot = {
      name: 'My average breakfast',
      source: 'average',
      basisUnit: 'serving',
      nutrients: feast,
      servings: portion,
      defaultServingId: 'bowl',
    }
    await ateOf('2026-06-12', feast, 'breakfast', { custom: undefined, sourceKind: 'custom', snapshot })
    expect(await averageOf('breakfast'), 'not today, another meal, long ago or an average').toMatchObject(mean)

    for (const [meal, date, code] of [
      ['second breakfast', today, 'not_found'],
      ['drinks', today, 'not_found'],
      ['lunch', '2026-02-29', 'invalid_date'],
      ['lunch', 'today', 'invalid_date'],
    ] as const)
      expect.soft(await app.refusal(diary.average, { params: { date }, query: { meal } }), `${meal} ${date}`).toBe(code)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows the main meals by their names in both languages, and shares the rest between the others', async ({
    app,
    today,
  }) => {
    const names = [
      'Petit-déjeuner',
      'Déjeuner',
      'Dîner',
      'Snacks',
      'Collation du soir',
      'Supper',
      'Thé',
      'Encas',
      'Goûter',
    ]
    const mealSlots = names.map((name, at) => ({ id: `m${at}`, name }))
    const shares = async (count: number): Promise<unknown[]> => {
      await app.ask(profile.change, { body: { settings: { mealSlots: mealSlots.slice(0, count) } } })
      const all = mealSlots
        .slice(0, count)
        .map(({ id }) => app.ask(diary.average, { params: { date: today }, query: { meal: id } }))
      return (await Promise.all(all)).map(({ share }) => Math.round(1000 * share) / 1000)
    }
    expect(await shares(5)).toEqual([0.25, 0.3, 0.3, 0.075, 0.075])
    expect((await shares(9)).slice(5), 'a twentieth at least').toEqual([0.3, 0.05, 0.05, 0.05])
  })
})
