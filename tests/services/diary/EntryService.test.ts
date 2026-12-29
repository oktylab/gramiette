import { describe, expect } from 'vitest'
import { diary } from '@/contracts/diary'
import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { foods } from '@/contracts/foods'
import { profile } from '@/contracts/profile'
import { recipes } from '@/contracts/recipes'
import { entryAgain } from '@/components/food/entryAgain'
import type { Sent } from '@/core/endpoint'
import { plain, record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

type Input = Sent<typeof diaryEntries.add>['body']
type Change = Sent<typeof diaryEntries.change>['body']

/**
 * `date`, `nextDay`; `buckwheat`: a food of which a mug has 560 kcal, and `foodId`: its id in the catalogue;
 * `log(entry)`: adds a serving of it to breakfast, but for what `entry` says; `change(id, body)`: the changed entry;
 * `removedAndBack(entry)`: the one that Undo made of it; `namesOn(date)`: each meal with something in it, and what
 */
const it = base
  .extend('date', '2026-10-01')
  .extend('nextDay', '2026-10-02')
  .extend(
    'buckwheat',
    record({
      name: 'Buckwheat',
      nutrients: { energy: 350, protein: 12, fat: 3 },
      servings: [{ id: 'mug', label: 'mug', quantity: 160, unit: 'g' }],
      defaultServingId: 'mug',
    }),
  )
  .extend('foodId', async ({ app: _app, buckwheat }) => {
    const [id = ''] = await stored(buckwheat)
    return id
  })
  .extend('log', ({ app, date, foodId }) => async (entry: Partial<Input>): Promise<Entry> => {
    const body = { date, mealSlot: 'breakfast', foodId, amount: 1, unit: 'serving', ...entry }
    return (await app.ask(diaryEntries.add, { body })).entry
  })
  .extend('change', ({ app }) => async (id: string, body: Change): Promise<Entry> => {
    return (await app.ask(diaryEntries.change, { params: { id }, body })).entry
  })
  .extend('removedAndBack', ({ app }) => async (entry: Entry): Promise<Entry> => {
    await app.ask(diaryEntries.remove, { params: { id: entry.id } })
    return (await app.ask(diaryEntries.add, { body: entryAgain(entry) })).entry
  })
  .extend('namesOn', ({ app }) => async (date: string): Promise<string[][]> => {
    const { meals } = await app.ask(diary.day, { params: { date } })
    const eaten = meals.filter(({ entries }) => entries.length > 0)
    return eaten.map(({ id, entries }) => [id, ...entries.map(({ name }) => name)])
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works out the nutrients of a serving', async ({ log }) => {
    const entry = await log({})

    expect(entry.nutrients.energy).toBeCloseTo(560)
    expect(entry).toMatchObject({ equivalentQuantity: 160, equivalentUnit: 'g', sourceKind: 'search', position: 0 })
    expect(entry.snapshot.license).toBe('CC0-1.0')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a measured zero apart from what nobody knows', async ({ log }) => {
    const [water] = await stored(record({ name: 'Water', basisUnit: 'ml', nutrients: { energy: 0 } }))
    const { nutrients } = await log({ foodId: water, amount: 500, unit: 'ml' })
    expect(nutrients).toEqual({ energy: 0 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts each entry after the last one of its meal', async ({ log }) => {
    await log({})
    expect((await log({})).position).toBe(1)
    expect((await log({ mealSlot: 'lunch' })).position).toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes numbers that belong to no food, and drops nutrients it does not know', async ({ log }) => {
    const entry = await log({
      foodId: null,
      custom: { name: '  Wedding cake ', nutrients: { energy: 430, magic: 3 } },
      sourceKind: 'custom',
      estimated: true,
      note: 'two slices',
    })
    expect(entry).toMatchObject({
      foodId: null,
      recipeId: null,
      name: 'Wedding cake',
      nutrients: { energy: 430 },
      estimated: true,
      note: 'two slices',
      snapshot: { source: 'custom', basisUnit: 'serving' },
    })
    expect(entry.nutrients).not.toHaveProperty('magic')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('logs the name in the language of the person, and the food keeps its own', async ({ app, log }) => {
    const [chicken = ''] = await stored(
      plain('100', 'Chicken breast, raw', 110, { names: { fr: 'Poulet, blanc, cru' } }),
    )
    await app.ask(profile.change, { body: { locale: 'fr' } })
    expect((await log({ foodId: chicken, amount: 100, unit: 'g' })).name).toBe('Poulet, blanc, cru')
    expect((await app.ask(foods.get, { params: { id: chicken } })).food.name).toBe('Chicken breast, raw')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a unit that needs a density', { amount: 100, unit: 'ml' }, 'needs_density'],
    ['a unit it does not know', { unit: 'stones' }, 'unknown_unit'],
    ['a portion the food does not have', { unit: 'serving:odd' }, 'no_serving'],
    ['a meal the person does not have', { mealSlot: 'brunch' }, 'unknown_meal'],
    ['nothing to log', { foodId: null }, 'nothing_to_log'],
    ['a food that is not there', { foodId: '00000000-0000-4000-8000-000000000000' }, 'not_found'],
    ['a recipe that is not there', { foodId: null, recipeId: '00000000-0000-4000-8000-000000000000' }, 'not_found'],
    ['an amount of 0', { amount: 0 }, 'invalid_input'],
    ['an amount above 100000', { amount: 100_001 }, 'invalid_input'],
    ['a note of 501 letters', { note: 'x'.repeat(501) }, 'invalid_input'],
    ['a source of the past', { sourceKind: 'ai_photo' }, 'invalid_input'],
  ] as const)('refuses %s', async ([, entry, code], { app, date, foodId }) => {
    const body = { date, mealSlot: 'breakfast', foodId, amount: 1, unit: 'serving', ...entry }
    expect(await app.refusal(diaryEntries.add, { body })).toBe(code)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes an amount of exactly 100000 and a note of 500 letters', async ({ log }) => {
    const entry = await log({ amount: 100_000, unit: 'g', note: 'x'.repeat(500) })
    expect(entry.nutrients.energy).toBeCloseTo(350_000)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add, to undo a removal', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings its own numbers back, not those its food has by now', async ({ app, log, removedAndBack }) => {
    const label = { name: 'Flour', basisUnit: 'g' as const, nutrients: { energy: 250 } }
    const { food } = await app.ask(foods.save, { body: label })
    const flour = await log({ foodId: food.id, amount: 200, unit: 'g' })
    await app.ask(foods.update, { params: { id: food.id }, body: { ...label, nutrients: { energy: 350 } } })

    const back = await removedAndBack(flour)

    expect(back.nutrients.energy).toBeCloseTo(500)
    expect(back.snapshot).toEqual(flour.snapshot)
    expect(back.foodId).toBe(food.id)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does the same for a portion of a recipe that changed', async ({ app, foodId, log, removedAndBack }) => {
    const dish = { name: 'Porridge', servings: 1, ingredients: [{ foodId, amount: 100, unit: 'g' }] }
    const { recipe } = await app.ask(recipes.save, { body: dish })
    const portion = await log({ foodId: null, recipeId: recipe.id, amount: 1, unit: 'serving' })
    await app.ask(recipes.change, { params: { id: recipe.id }, body: { ...dish, servings: 2 } })

    const back = await removedAndBack(portion)

    expect(back.nutrients.energy).toBeCloseTo(350)
    expect(back).toMatchObject({ recipeId: recipe.id, snapshot: portion.snapshot })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps what a loose copy has no place for: the flags and the density', async ({ log, removedAndBack }) => {
    const oil = record({
      name: 'Cod liver oil',
      basisUnit: 'ml',
      nutrients: { energy: 830, vitamin_d: 230 },
      nutrientFlags: { vitamin_d: 'estimated' },
      density: 0.92,
    })
    const [foodId] = await stored(oil)
    const spoon = await log({ foodId, amount: 9.2, unit: 'g' })
    const back = await removedAndBack({ ...spoon, foodId: null })
    expect(back).toMatchObject({ foodId: null, nutrientFlags: spoon.nutrientFlags, snapshot: { density: 0.92 } })
    // 10 ml
    expect(back.nutrients.energy).toBeCloseTo(83)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works a new amount out from the copy, not from the food of today', async ({ buckwheat, log, change }) => {
    const { id } = await log({})
    await stored({ ...buckwheat, nutrients: { energy: 341 } })

    const changed = await change(id, { amount: 2 })

    expect(changed.nutrients.energy).toBeCloseTo(1120)
    expect(changed.snapshot.nutrients.energy).toBe(350)
    expect((await log({ amount: 100, unit: 'g' })).nutrients.energy).toBe(341)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves alone what is not sent', async ({ log, change }) => {
    const before = await log({ note: 'warm', estimated: true })
    const { updatedAt: _updatedAt, ...after } = await change(before.id, { mealSlot: 'lunch', date: '2026-10-02' })
    expect({ ...before, mealSlot: 'lunch', date: '2026-10-02' }).toMatchObject(after)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('forgets a note that is sent as null', async ({ log, change }) => {
    const { id } = await log({ note: 'warm' })
    expect((await change(id, { note: null })).note).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses an unknown meal and an unknown unit, and changes nothing', async ({ app, date, log, namesOn }) => {
    const { id } = await log({})
    expect(await app.refusal(diaryEntries.change, { params: { id }, body: { mealSlot: 'brunch' } })).toBe(
      'unknown_meal',
    )
    expect(await app.refusal(diaryEntries.change, { params: { id }, body: { unit: 'stones' } })).toBe('unknown_unit')
    expect(await namesOn(date)).toEqual([['breakfast', 'Buckwheat']])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('duplicate', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands beside the original, or in the meal and on the day asked for', async ({ app, date, log }) => {
    const { id } = await log({})
    const { entry: twin } = await app.ask(diaryEntries.duplicate, { params: { id }, body: {} })
    expect(twin).toMatchObject({ date, mealSlot: 'breakfast', position: 1, sourceKind: 'copy' })

    const { entry: snack } = await app.ask(diaryEntries.duplicate, {
      params: { id },
      body: { date: '2026-10-02', mealSlot: 'snacks' },
    })
    expect(snack).toMatchObject({ date: '2026-10-02', mealSlot: 'snacks', position: 0, sourceKind: 'copy' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses an unknown meal', async ({ app, log }) => {
    const { id } = await log({})
    expect(await app.refusal(diaryEntries.duplicate, { params: { id }, body: { mealSlot: 'brunch' } })).toBe(
      'unknown_meal',
    )
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('copy', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // 560 + 150 + 430 kcal
  it.beforeEach(async ({ log }) => {
    const [yogurt] = await stored(plain('yogurt', 'Yogurt', 60))
    await log({})
    await log({ foodId: yogurt, amount: 250, unit: 'g' })
    await log({ mealSlot: 'snacks', foodId: null, custom: { name: 'Wedding cake', nutrients: { energy: 430 } } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings a meal to the table of another one', async ({ app, date, nextDay, namesOn }) => {
    const body = { fromDate: date, fromMeal: 'breakfast', toDate: nextDay, toMeal: 'lunch' }
    const { entries } = await app.ask(diaryEntries.copy, { body })
    expect(entries.map(({ sourceKind }) => sourceKind)).toEqual(['copy', 'copy'])
    expect(await namesOn(nextDay)).toEqual([['lunch', 'Buckwheat', 'Yogurt']])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings a day whole, each thing into its own meal', async ({ app, date, nextDay, namesOn }) => {
    await app.ask(diaryEntries.copy, { body: { fromDate: date, toDate: nextDay } })
    expect(await namesOn(nextDay)).toEqual(await namesOn(date))
    const { totals } = await app.ask(diary.day, { params: { date: nextDay } })
    expect(totals).toMatchObject({ count: 3, totals: { energy: 1140 } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has nothing to bring from a day without entries', async ({ app, nextDay, namesOn }) => {
    const body = { fromDate: '2026-08-15', toDate: nextDay }
    expect(await app.ask(diaryEntries.copy, { body })).toEqual({ entries: [] })
    expect(await namesOn(nextDay)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('needs a meal the person has', async ({ app, date, nextDay }) => {
    const body = { fromDate: date, toDate: nextDay, toMeal: 'supper' }
    expect(await app.refusal(diaryEntries.copy, { body })).toBe('unknown_meal')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('remove', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('forgets a removed entry, and says so when it is removed twice', async ({ app, date, log, namesOn }) => {
    const { id } = await log({})
    await app.ask(diaryEntries.remove, { params: { id } })

    expect(await namesOn(date)).toEqual([])
    expect(await app.refusal(diaryEntries.remove, { params: { id } })).toBe('not_found')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change, remove and duplicate', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['00000000-0000-4000-8000-000000000000', 'not-an-id'])(
    'finds nothing under the id %s',
    async (id, { app }) => {
      expect(await app.refusal(diaryEntries.change, { params: { id }, body: { amount: 1 } })).toBe('not_found')
      expect(await app.refusal(diaryEntries.remove, { params: { id } })).toBe('not_found')
      expect(await app.refusal(diaryEntries.duplicate, { params: { id }, body: {} })).toBe('not_found')
    },
  )
})
