import { describe, expect } from 'vitest'
import type { Entry } from '@/contracts/diaryEntries'
import { type Recipe, recipes } from '@/contracts/recipes'
import { record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it/recipeEntries'
import { stored } from '../../plugins/person'

/**
 * `saveEaten(name, entryIds)`: the recipe made of them; `logFoods(id, date)`: the entries it became in the lunch of
 * that day
 */
const it = base
  .extend('saveEaten', ({ app }) => async (name: string, entryIds: string[]): Promise<Recipe> => {
    return (await app.ask(recipes.saveEaten, { body: { name, entryIds } })).recipe
  })
  .extend('logFoods', ({ app }) => async (id: string, date: string): Promise<Entry[]> => {
    return (await app.ask(recipes.logFoods, { params: { id }, body: { date, mealSlot: 'lunch' } })).entries
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('saveEaten', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is one portion of its foods, quick ones too, and goes in food by food', async ({
    rice,
    eat,
    quick,
    lunch,
    saveEaten,
  }) => {
    const olives = await quick('Olives')
    const bowl = await eat({ foodId: rice, amount: 150, unit: 'g', sourceKind: 'search' })
    const recipe = await saveEaten('  Usual lunch ', [olives.id, bowl.id])
    expect(recipe).toMatchObject({ name: 'Usual lunch', servings: 1, split: true })
    // 10 + 1.5 x 130
    expect(recipe.nutrition.perServing.energy).toBeCloseTo(205)
    expect(recipe.ingredients).toMatchObject([
      { foodId: null, amount: 1, snapshot: { name: 'Olives' } },
      { foodId: rice, amount: 150, snapshot: { name: 'Rice' } },
    ])
    expect((await lunch()).entries.map(({ partOf }) => partOf)).toEqual([recipe.id, recipe.id])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a least when something in it does not state its calories', async ({ eat, quick, saveEaten }) => {
    const [sauce = ''] = await stored(record({ sourceId: 's', name: 'Sauce', nutrients: { fat: 1 } }))
    const silent = await eat({ foodId: sauce, amount: 100, unit: 'g', sourceKind: 'search' })
    const { nutrition } = await saveEaten('Lunch', [(await quick('Olives')).id, silent.id])
    expect(nutrition).toMatchObject({ perServing: { energy: 10 }, flags: { energy: 'partial' } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the order its foods are shown in', async ({ chili, eat, quick, unpack, saveEaten }) => {
    const first = await quick('Soup')
    const dish = await eat({ recipeId: chili })
    const last = await quick('Lemon')
    // what a dish is unpacked into is stored last, and shown where the dish was
    const { entries } = await unpack(dish)
    const { ingredients } = await saveEaten(
      'Bowl',
      [last, ...entries, first].map(({ id }) => id),
    )
    expect(ingredients.map(({ snapshot }) => snapshot.name)).toEqual(['Soup', 'Rice', 'Beans', 'Lemon'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    [
      'an entry that is not there',
      { name: 'Nothing', entryIds: ['00000000-0000-4000-8000-000000000000'] },
      'not_found',
    ],
    ['no entries', { name: 'Nothing', entryIds: [] }, 'invalid_input'],
    [
      'more than 60 entries',
      { name: 'A lot', entryIds: Array.from({ length: 61 }, () => '00000000-0000-4000-8000-000000000000') },
      'invalid_input',
    ],
    ['an empty name', { name: '  ', entryIds: ['00000000-0000-4000-8000-000000000000'] }, 'invalid_input'],
    [
      'a name of 121 letters',
      { name: 'x'.repeat(121), entryIds: ['00000000-0000-4000-8000-000000000000'] },
      'invalid_input',
    ],
  ] as const)('is refused with %s', async ([, body, code], { app }) => {
    expect(await app.refusal(recipes.saveEaten, { body })).toBe(code)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('logFoods', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts as eaten where it was made from and where it is logged', async ({
    app,
    quick,
    lunch,
    saveEaten,
    logFoods,
  }) => {
    const { id } = await saveEaten('Usual lunch', [(await quick('Soup')).id, (await quick('Bread')).id])
    const entries = await logFoods(id, '2026-12-12')
    expect((await lunch('2026-12-12')).entries).toMatchObject(entries)
    expect(entries).toMatchObject([
      { name: 'Soup', position: 0, partOf: id, recipeId: null, sourceKind: 'recipe', nutrients: { energy: 10 } },
      { name: 'Bread', position: 1, partOf: id, recipeId: null, sourceKind: 'recipe', nutrients: { energy: 10 } },
    ])
    const { items } = await app.ask(recipes.list, {})
    const usual = items.find((item) => item.id === id)
    expect(usual?.last).toEqual({ amount: 1, unit: 'serving', mealSlot: 'lunch', at: entries[0]?.createdAt })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes in one portion of any recipe', async ({ chili, logFoods }) => {
    const entries = await logFoods(chili, '2026-12-12')
    expect(entries.map(({ name, amount, unit }) => [name, amount, unit])).toEqual([
      ['Rice', 150, 'g'],
      ['Beans', 100, 'g'],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes into no meal the person does not have, and nothing goes in under an unknown id', async ({
    app,
    date,
    chili,
    lunch,
  }) => {
    const body = { date, mealSlot: 'lunch' }
    const refusal = (id: string, then: object = {}): Promise<string> =>
      app.refusal(recipes.logFoods, { params: { id }, body: { ...body, ...then } })
    expect(await refusal(chili, { mealSlot: 'brunch' })).toBe('unknown_meal')
    expect(await refusal('00000000-0000-4000-8000-000000000000')).toBe('not_found')
    expect(await refusal('not-an-id')).toBe('not_found')
    expect((await lunch()).entries).toEqual([])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('remove and restore, of a recipe that was eaten food by food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('deleted, leaves its entries without the link; brought back, has them again', async ({
    app,
    quick,
    lunch,
    saveEaten,
  }) => {
    const { id } = await saveEaten('Soup day', [(await quick('Soup')).id])
    const [list, before] = [await app.ask(recipes.list, {}), await lunch()]
    const { undo } = await app.ask(recipes.remove, { params: { id } })
    expect((await lunch()).entries).toMatchObject([{ name: 'Soup', partOf: null }])

    await app.ask(recipes.restore, { body: undo })
    expect(await app.ask(recipes.list, {})).toEqual(list)
    expect((await lunch()).entries).toEqual(before.entries)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves an entry with the recipe it became in the meantime', async ({ app, quick, lunch, saveEaten }) => {
    const { id } = await saveEaten('Soup day', [(await quick('Soup')).id])
    const { undo } = await app.ask(recipes.remove, { params: { id } })
    const other = await saveEaten('Another', undo.partIds)
    await app.ask(recipes.restore, { body: undo })
    expect((await lunch()).entries[0]?.partOf).toBe(other.id)
  })
})
