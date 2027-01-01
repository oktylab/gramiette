import { describe, expect } from 'vitest'
import type { Sent } from '@/shared/core/endpoint'
import { diary } from '@/shared/schemas/diary/diary'
import { diaryEntries, type Entry } from '@/shared/schemas/diary/diaryEntries'
import { foods } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import { profile } from '@/shared/schemas/profile/profile'
import { plain, record } from '../../plugins/builders/foods'
import { energySnapshot } from '../../plugins/builders/recipes'
import { stored } from '../../plugins/person'
import { phoneWith } from '../../plugins/rawRows'
import { it as base } from '../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Input = Sent<typeof diaryEntries.add>['body']

type Change = Sent<typeof diaryEntries.change>['body']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('date', '2026-10-01')
  .extend(
    'buckwheat',
    record({
      name: 'Buckwheat',
      nutrients: { energy: 350, protein: 12, fat: 3 },
      servings: [{ id: 'mug', label: 'mug', quantity: 160, unit: 'g' }],
      defaultServingId: 'mug',
    }),
  )
  .extend('foodId', ({ app, buckwheat }) => app.stored(buckwheat))
  .extend('log', ({ app, date, foodId }) => async (entry: Partial<Input>): Promise<Entry> => {
    const body = { date, mealSlot: 'breakfast', foodId, amount: 1, unit: 'serving', ...entry }
    return (await app.ask(diaryEntries.add, { body })).item
  })
  .extend('namesOn', ({ app }) => async (date: string): Promise<string[][]> => {
    const { meals } = await app.ask(diary.get, { params: { date } })
    const eaten = meals.filter(({ entries }) => entries.length > 0)
    return eaten.map(({ id, entries }) => [id, ...entries.map(({ name }) => name)])
  })
  .extend('change', ({ app }) => async (id: string, body: Change): Promise<Entry> => {
    return (await app.ask(diaryEntries.change, { params: { id }, body })).item
  })
  .extend('called', ({ log }) => (name: string, mealSlot = 'breakfast'): Promise<Entry> => {
    return log({ foodId: null, custom: { name, nutrients: { energy: 100 } }, mealSlot })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('an entry of the diary', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the numbers of its food for the amount, kept when the food changes', async ({
    app,
    buckwheat,
    log,
    change,
  }) => {
    const mug = await log({ note: 'warm', estimated: true })
    expect(mug.nutrients.energy).toBeCloseTo(560)
    expect(mug).toMatchObject({ equivalentQuantity: 160, equivalentUnit: 'g', sourceKind: 'search', position: 0 })
    expect(mug.snapshot.license).toBe('CC0-1.0')

    await stored({ ...buckwheat, nutrients: { energy: 341 } })
    const { updatedAt: _then, ...moved } = await change(mug.id, { mealSlot: 'lunch', date: '2026-10-02' })
    expect({ ...mug, mealSlot: 'lunch', date: '2026-10-02' }, 'what is not sent stays').toMatchObject(moved)
    const two = await change(mug.id, { amount: 2, note: null })
    expect(two.nutrients.energy, 'by the copy, not by the food of today').toBeCloseTo(1120)
    expect(two.note).toBeNull()
    expect((await log({ amount: 100, unit: 'g' })).nutrients.energy, 'a new one takes the new food').toBe(341)

    const [water] = await stored(record({ name: 'Water', basisUnit: 'ml', nutrients: { energy: 0 } }))
    expect((await log({ foodId: water, amount: 500, unit: 'ml' })).nutrients, 'a zero is not nothing').toEqual({
      energy: 0,
    })
    const most = await log({ amount: 100_000, unit: 'g', note: 'x'.repeat(500) })
    expect(most.nutrients.energy).toBeCloseTo(341_000)

    const chicken = await app.stored(plain('100', 'Chicken breast, raw', 110, { names: { fr: 'Poulet, blanc, cru' } }))
    await app.ask(profile.change, { body: { locale: 'fr' } })
    expect((await log({ foodId: chicken, amount: 100, unit: 'g' })).name).toBe('Poulet, blanc, cru')
    expect((await app.ask(foods.get, { params: { id: chicken } })).item.name).toBe('Chicken breast, raw')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be numbers that belong to no food', async ({ log }) => {
    const custom = { name: '  Wedding cake ', nutrients: { energy: 430, magic: 3 } }
    const cake = await log({ foodId: null, custom, sourceKind: 'custom', estimated: true, note: 'two slices' })
    expect(cake).toMatchObject({
      foodId: null,
      name: 'Wedding cake',
      estimated: true,
      note: 'two slices',
      snapshot: { source: 'custom', basisUnit: 'serving' },
    })
    expect(cake.nutrients, 'without what is no nutrient').toEqual({ energy: 430 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands behind the last of its meal, and moves, is copied and goes away', async ({
    app,
    date,
    called,
    log,
    namesOn,
  }) => {
    const move = ({ id }: Entry, mealSlot: string, place: number): Promise<unknown> =>
      app.ask(diaryEntries.move, { params: { id }, body: { mealSlot, place } })
    const tea = await called('Tea')
    await called('Toast')
    const jam = await called('Jam')
    await called('Soup', 'lunch')
    await called('Bread', 'lunch')
    await move(tea, 'lunch', 1)
    await move(jam, 'breakfast', 0)
    expect(await namesOn(date)).toEqual([
      ['breakfast', 'Jam', 'Toast'],
      ['lunch', 'Soup', 'Tea', 'Bread'],
    ])
    await move(jam, 'lunch', 9)
    expect(await namesOn(date), 'let go behind the end').toEqual([
      ['breakfast', 'Toast'],
      ['lunch', 'Soup', 'Tea', 'Bread', 'Jam'],
    ])

    const copy = { fromDate: date, fromMeal: 'breakfast', toDate: '2026-10-02', toMeal: 'lunch' }
    const { items } = await app.ask(diaryEntries.copy, { body: copy })
    expect(items).toMatchObject([{ name: 'Toast', sourceKind: 'copy' }])
    const { items: whole } = await app.ask(diaryEntries.copy, { body: { fromDate: date, toDate: '2026-10-03' } })
    expect(whole.map(({ position }) => position).toSorted(), 'each in a place of its own').toEqual([0, 0, 1, 2, 3])
    expect(await namesOn('2026-10-02')).toEqual([['lunch', 'Toast']])
    expect(await namesOn('2026-10-03'), 'a whole day, each into its own meal').toEqual(await namesOn(date))
    expect((await app.ask(diary.get, { params: { date: '2026-10-03' } })).totals).toMatchObject({
      count: 5,
      totals: { energy: 500 },
    })
    expect(await app.ask(diaryEntries.copy, { body: { fromDate: '2026-08-15', toDate: date } })).toEqual({ items: [] })

    const twin = async (body: object): Promise<Entry> =>
      (await app.ask(diaryEntries.duplicate, { params: { id: tea.id }, body })).item
    expect(await twin({})).toMatchObject({ date, mealSlot: 'lunch', position: 4, sourceKind: 'copy' })
    expect(await twin({ date: '2026-10-04', mealSlot: 'snacks' })).toMatchObject({
      date: '2026-10-04',
      mealSlot: 'snacks',
      position: 0,
    })

    await app.ask(diaryEntries.remove, { params: { id: tea.id } })
    expect((await namesOn(date))[1], 'its twin stays').toEqual(['lunch', 'Soup', 'Bread', 'Jam', 'Tea'])
    expect(await app.refusal(diaryEntries.remove, { params: { id: tea.id } }), 'a second time').toBe('not_found')
    expect((await log({ foodId: null, custom: { name: 'Egg', nutrients: {} } })).position, 'behind the last').toBe(2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes back after a removal with the numbers it had, not those of today', async ({ app, foodId, log }) => {
    const back = async (entry: Entry, what: object): Promise<Entry> => {
      await app.ask(diaryEntries.remove, { params: { id: entry.id } })
      const { date, mealSlot, amount, unit, snapshot: kept } = entry
      const body = { date, mealSlot, amount, unit, sourceKind: 'copy' as const, kept, ...what }
      return (await app.ask(diaryEntries.add, { body })).item
    }
    const label = { name: 'Flour', basisUnit: 'g' as const, nutrients: { energy: 250 } }
    const { item: food } = await app.ask(foods.add, { body: label })
    const flour = await log({ foodId: food.id, amount: 200, unit: 'g' })
    await app.ask(foods.save, { params: { id: food.id }, body: { ...label, nutrients: { energy: 350 } } })
    const { nutrients, snapshot } = await back(flour, { foodId: food.id })
    expect([nutrients.energy, snapshot], 'a food').toEqual([500, flour.snapshot])

    const dish = { name: 'Porridge', servings: 1, ingredients: [{ foodId, amount: 100, unit: 'g' }] }
    const { item: recipe } = await app.ask(recipes.add, { body: dish })
    const portion = await log({ foodId: recipe.id, amount: 1, unit: 'serving' })
    await app.ask(recipes.save, { params: { id: recipe.id }, body: { ...dish, servings: 2 } })
    expect(await back(portion, { foodId: recipe.id }), 'a portion').toMatchObject({
      foodId: recipe.id,
      nutrients: portion.nutrients,
      snapshot: portion.snapshot,
    })

    const oil = { name: 'Cod liver oil', basisUnit: 'ml' as const, nutrients: { energy: 830, vitamin_d: 230 } }
    const [oilId] = await stored(record({ ...oil, nutrientFlags: { vitamin_d: 'estimated' }, density: 0.92 }))
    const spoon = await log({ foodId: oilId, amount: 9.2, unit: 'g' })
    const loose = await back(spoon, { snapshot: { ...oil, source: 'usda', nutrients: { energy: 830 } } })
    expect(loose, 'also what a loose copy has no place for').toMatchObject({
      foodId: null,
      nutrientFlags: spoon.nutrientFlags,
      snapshot: { density: 0.92 },
    })
    expect(loose.nutrients.energy).toBeCloseTo(83)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused when it cannot be, and the day stays as it was', async ({ app, date, foodId, log, namesOn }) => {
    const nobody = '00000000-0000-4000-8000-000000000000'
    const wedding = { foodId: null, custom: { name: 'Wedding cake', nutrients: { energy: 430 } } }
    const add = {
      'grams or ml without a density': [{ amount: 100, unit: 'ml' }, 'needs_density'],
      'a unit nobody knows': [{ unit: 'stones' }, 'unknown_unit'],
      'a portion the food does not have': [{ unit: 'serving:odd' }, 'no_serving'],
      'a meal the person does not have': [{ mealSlot: 'brunch' }, 'unknown_meal'],
      'grams of what is only counted': [{ ...wedding, unit: 'g' }, 'serving_basis'],
      nothing: [{ foodId: null }, 'nothing_to_log'],
      'a food that is not there': [{ foodId: nobody }, 'not_found'],
      'an amount of 0': [{ amount: 0 }, 'invalid_input'],
      'too much': [{ amount: 100_001 }, 'invalid_input'],
      'too long a note': [{ note: 'x'.repeat(501) }, 'invalid_input'],
      'a source nobody knows': [{ sourceKind: 'guessed' }, 'invalid_input'],
    } as const
    for (const [what, [entry, code]] of Object.entries(add)) {
      const body = { date, mealSlot: 'breakfast', foodId, amount: 1, unit: 'serving', ...entry }
      expect.soft(await app.refusal(diaryEntries.add, { body }), what).toBe(code)
    }

    const [mug, cake] = [await log({}), await log(wedding)]
    const before = await namesOn(date)
    const change = [
      [mug, { mealSlot: 'brunch' }, 'unknown_meal'],
      [mug, { unit: 'stones' }, 'unknown_unit'],
      [mug, { unit: 'ml' }, 'needs_density'],
      [mug, { unit: 'serving:odd' }, 'no_serving'],
      [cake, { unit: 'g' }, 'serving_basis'],
    ] as const
    for (const [{ id }, body, code] of change)
      expect.soft(await app.refusal(diaryEntries.change, { params: { id }, body }), `changed: ${code}`).toBe(code)
    const brunch = { params: { id: mug.id }, body: { mealSlot: 'brunch', place: 0 } }
    expect.soft(await app.refusal(diaryEntries.move, brunch)).toBe('unknown_meal')
    expect
      .soft(await app.refusal(diaryEntries.duplicate, { ...brunch, body: { mealSlot: 'brunch' } }))
      .toBe('unknown_meal')
    const copy = { fromDate: date, toDate: '2026-10-02', toMeal: 'supper' }
    expect.soft(await app.refusal(diaryEntries.copy, { body: copy })).toBe('unknown_meal')
    expect(await namesOn(date)).toEqual(before)

    for (const id of [nobody, 'not-an-id']) {
      const [params, place] = [{ id }, { mealSlot: 'lunch', place: 0 }]
      expect
        .soft(await app.refusal(diaryEntries.change, { params, body: { amount: 1 } }), `change ${id}`)
        .toBe('not_found')
      expect.soft(await app.refusal(diaryEntries.move, { params, body: place }), `move ${id}`).toBe('not_found')
      expect.soft(await app.refusal(diaryEntries.remove, { params }), `remove ${id}`).toBe('not_found')
      expect.soft(await app.refusal(diaryEntries.duplicate, { params, body: {} }), `duplicate ${id}`).toBe('not_found')
      expect.soft(await app.refusal(diaryEntries.unpack, { params }), `unpack ${id}`).toBe('not_found')
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('without an end to its amount, which a file can bring, takes no other unit', async ({ app }) => {
    const id = '00000000-0000-4000-8000-000000000001'
    const eaten = { name: 'Rice', amount: 'Infinity', unit: 'g', nutrients: {}, snapshot: energySnapshot('Rice', 350) }
    await phoneWith(async (add) => {
      await add('profiles', { id, settings: {} })
      const when = { user_id: id, date: '2026-10-01', meal_slot: 'lunch', source_kind: 'search' }
      await add('diary_entries', { id, ...when, ...eaten })
    })
    expect(await app.refusal(diaryEntries.change, { params: { id }, body: { unit: 'kg' } })).toBe('invalid_amount')
  })
})
