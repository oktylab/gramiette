import { sql } from 'drizzle-orm'
import { assert, describe, expect } from 'vitest'
import { diary, type DiaryDay } from '@/contracts/diary'
import { diaryEntries, type Entry, type Unpacked } from '@/contracts/diaryEntries'
import { type Recipe, recipes } from '@/contracts/recipes'
import type { Sent } from '@/core/endpoint'
import { openScope } from '@/entrypoints/api/database'
import { EGG, plain, record } from '../../plugins/builders/foods'
import { grams, part } from '../../plugins/builders/recipes'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

type Input = Sent<typeof diaryEntries.add>['body']
type Lunch = DiaryDay['meals'][number]
type Undo = Sent<typeof diaryEntries.pack>['body']

/**
 * `date`; `rice`, `egg`: ids of foods; `chili`: that of a recipe of four portions, 600 g of rice and 400 g of beans;
 * `saveRecipe(body)`: the id of a new one; `eat(entry)`: adds one portion to lunch, but for what `entry` says;
 * `quick(name)`: adds 10 kcal to lunch; `lunch(date)`: what is in it; `unpack(entry)`: what the app answers, and
 * `undoOf(unpacked)`: what then packs it again; `saveEaten(name, entryIds)`: the recipe made of them;
 * `logFoods(id, date)`: the entries it became in the lunch of that day
 */
const it = base
  .extend('date', '2026-12-07')
  .extend('rice', async ({ app: _app }) => {
    const [id = ''] = await stored(plain('r', 'Rice', 130))
    return id
  })
  .extend('egg', async ({ app: _app }) => {
    const [id = ''] = await stored(EGG)
    return id
  })
  .extend('saveRecipe', ({ app }) => async (body: Sent<typeof recipes.save>['body']): Promise<string> => {
    return (await app.ask(recipes.save, { body })).recipe.id
  })
  .extend('chili', async ({ rice, saveRecipe }) => {
    const [beans = ''] = await stored(plain('b', 'Beans', 110))
    return saveRecipe({ name: 'Rice and beans', servings: 4, ingredients: [grams(rice, 600), grams(beans, 400)] })
  })
  .extend('eat', ({ app, date }) => async (entry: Partial<Input>): Promise<Entry> => {
    const body = { date, mealSlot: 'lunch', amount: 1, unit: 'serving', sourceKind: 'recipe' as const, ...entry }
    return (await app.ask(diaryEntries.add, { body })).entry
  })
  .extend('quick', ({ eat }) => (name: string): Promise<Entry> => {
    return eat({ custom: { name, nutrients: { energy: 10 } }, sourceKind: 'custom' })
  })
  .extend('lunch', ({ app, date: today }) => async (date = today): Promise<Lunch> => {
    const { meals } = await app.ask(diary.day, { params: { date } })
    const found = meals.find(({ id }) => id === 'lunch')
    assert(found, 'there is always a lunch')
    return found
  })
  .extend('unpack', ({ app }) => ({ id }: Entry): Promise<Unpacked> => {
    return app.ask(diaryEntries.unpack, { params: { id } })
  })
  .extend('undoOf', () => ({ was, entries }: Unpacked): Undo => {
    assert(was.snapshot.source === 'recipe' && was.snapshot.recipeId, 'only a recipe was unpacked')
    const { recipeId } = was.snapshot
    const snapshot = { ...was.snapshot, foodId: null, recipeId, source: 'recipe' as const, packageQuantity: null }
    return { was: { ...was, snapshot }, entryIds: entries.map(({ id }) => id) }
  })
  .extend('saveEaten', ({ app }) => async (name: string, entryIds: string[]): Promise<Recipe> => {
    return (await app.ask(recipes.saveEaten, { body: { name, entryIds } })).recipe
  })
  .extend('logFoods', ({ app }) => async (id: string, date: string): Promise<Entry[]> => {
    return (await app.ask(recipes.logFoods, { params: { id }, body: { date, mealSlot: 'lunch' } })).entries
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('unpack', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts the ingredients of the portion eaten in its place, and the day adds up to the same', async ({
    rice,
    chili,
    eat,
    quick,
    lunch,
    unpack,
  }) => {
    await quick('Before')
    const entry = await eat({ recipeId: chili, amount: 2, note: 'at work', estimated: true })
    await quick('After')
    const total = (await lunch()).subtotal.totals.energy ?? 0

    await unpack(entry)

    const { entries, subtotal } = await lunch()
    // two of four portions: half
    expect(entries.map(({ name, amount, unit }) => [name, amount, unit])).toEqual([
      ['Before', 1, 'serving'],
      ['Rice', 300, 'g'],
      ['Beans', 200, 'g'],
      ['After', 1, 'serving'],
    ])
    expect(entries[1]).toMatchObject({ foodId: rice, recipeId: null, note: 'at work', estimated: true })
    expect(entries[2]?.note).toBeNull()
    expect(total).toBeCloseTo(630)
    expect(subtotal.totals.energy).toBeCloseTo(total)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('scales by weight', async ({ chili, eat, unpack }) => {
    const { entries } = await unpack(await eat({ recipeId: chili, amount: 100, unit: 'g' }))
    expect(entries.map(({ amount }) => amount)).toEqual([60, 40])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('scales by portions when the recipe has no weight', async ({ egg, saveRecipe, eat, unpack }) => {
    const omelette = await saveRecipe({
      name: 'Omelette',
      servings: 3,
      ingredients: [{ foodId: egg, amount: 6, unit: 'serving' }],
    })
    const { entries } = await unpack(await eat({ recipeId: omelette, amount: 1.5 }))
    expect(entries.map(({ amount, nutrients }) => [amount, nutrients.energy])).toEqual([[3, 210]])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes by the portion of then when the recipe lost its weight since', async ({
    app,
    rice,
    egg,
    chili,
    eat,
    unpack,
  }) => {
    // two portions of 250 g, half of the recipe
    const eaten = await eat({ recipeId: chili, amount: 500, unit: 'g' })
    const ingredients = [grams(rice, 600), { foodId: egg, amount: 6, unit: 'serving' }]
    await app.ask(recipes.change, { params: { id: chili }, body: { name: 'Fried rice', servings: 4, ingredients } })
    expect((await unpack(eaten)).entries.map(({ name, amount }) => [name, amount])).toEqual([
      ['Rice', 300],
      ['Egg', 3],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens one level: a recipe inside stays a recipe, and opens in turn', async ({
    egg,
    saveRecipe,
    chili,
    eat,
    lunch,
    unpack,
  }) => {
    const bowl = await saveRecipe({
      name: 'Bowl',
      servings: 2,
      ingredients: [part(chili, 500), { foodId: egg, amount: 2, unit: 'serving' }],
    })
    const { entries } = await unpack(await eat({ recipeId: bowl }))
    expect(entries.map(({ name, amount, recipeId }) => [name, amount, recipeId])).toEqual([
      ['Rice and beans', 250, chili],
      ['Egg', 1, null],
    ])

    for (const inner of entries.filter(({ recipeId }) => recipeId === chili)) await unpack(inner)
    expect((await lunch()).entries.map(({ name, amount }) => [name, amount])).toEqual([
      ['Rice', 150],
      ['Beans', 100],
      ['Egg', 1],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a food and a deleted recipe, and leaves the day alone', async ({ app, rice, chili, eat, lunch }) => {
    const food = await eat({ foodId: rice, amount: 100, unit: 'g', sourceKind: 'search' })
    const gone = await eat({ recipeId: chili })
    await app.ask(recipes.remove, { params: { id: chili } })

    expect(await app.refusal(diaryEntries.unpack, { params: { id: food.id } })).toBe('not_a_recipe')
    expect(await app.refusal(diaryEntries.unpack, { params: { id: gone.id } })).toBe('recipe_deleted')
    expect((await lunch()).entries).toHaveLength(2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['00000000-0000-4000-8000-000000000000', 'not-an-id'])(
    'finds nothing under the id %s',
    async (id, { app }) => {
      expect(await app.refusal(diaryEntries.unpack, { params: { id } })).toBe('not_found')
    },
  )
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('pack', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts back the very entry, with the numbers it was logged with, once', async ({
    app,
    egg,
    chili,
    eat,
    quick,
    lunch,
    unpack,
    undoOf,
  }) => {
    await quick('Before')
    const entry = await eat({ recipeId: chili, amount: 1.5, note: 'at work' })
    await quick('After')
    const before = await lunch()
    const undo = undoOf(await unpack(entry))
    // the recipe changes in between: what was eaten did not
    await app.ask(recipes.change, {
      params: { id: chili },
      body: { name: 'Other', servings: 1, ingredients: [{ foodId: egg, amount: 1, unit: 'serving' }] },
    })

    await app.ask(diaryEntries.pack, { body: undo })

    const withoutPlace = (entries: Entry[]): Entry[] => entries.map((each) => ({ ...each, position: 0, updatedAt: '' }))
    expect(withoutPlace((await lunch()).entries)).toEqual(withoutPlace(before.entries))

    expect(await app.refusal(diaryEntries.pack, { body: undo })).toBe('not_found')
    expect((await lunch()).entries).toHaveLength(3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works when the recipe is gone since', async ({ app, chili, eat, lunch, unpack, undoOf }) => {
    const entry = await eat({ recipeId: chili })
    const undo = undoOf(await unpack(entry))
    await app.ask(recipes.remove, { params: { id: chili } })

    await app.ask(diaryEntries.pack, { body: undo })

    const { entries, subtotal } = await lunch()
    expect(entries).toMatchObject([{ id: entry.id, name: 'Rice and beans', recipeId: null }])
    expect(subtotal.totals.energy).toBeCloseTo(305)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses what unpacking never answered, and leaves the day alone', async ({
    app,
    chili,
    eat,
    quick,
    lunch,
    unpack,
    undoOf,
  }) => {
    const entry = await eat({ recipeId: chili })
    const stays = await quick('Stays')
    const { was, entryIds } = undoOf(await unpack(entry))
    const { entries } = await lunch()

    const refusal = (body: object): Promise<string> => app.refusal(diaryEntries.pack, { body })
    const oddSnapshot = { ...was.snapshot, nutrients: { energy: 'a lot' } }
    expect(await refusal({ was, entryIds: [] })).toBe('invalid_input')
    expect(await refusal({ was: { ...was, amount: -1 }, entryIds })).toBe('invalid_input')
    expect(await refusal({ was: { ...was, snapshot: oddSnapshot }, entryIds })).toBe('invalid_input')
    expect(await refusal({ was: { ...was, id: stays.id }, entryIds })).toBe('meal_changed')
    expect((await lunch()).entries).toEqual(entries)
  })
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
  it('keeps the order its foods are shown in', async ({ app, quick, saveEaten }) => {
    const names = ['Rice', 'Beans', 'Tuna', 'Corn', 'Oil', 'Lemon']
    const entryIds: string[] = []
    for (const name of names) entryIds.push((await quick(name)).id)
    // a changed row is stored last, and with statistics the table is read as it is stored
    await app.ask(diaryEntries.change, { params: { id: entryIds[0] ?? '' }, body: { amount: 2 } })
    const { db } = await openScope()
    await db.execute(sql`analyze diary_entries`)
    const { ingredients } = await saveEaten('Bowl', entryIds)
    expect(ingredients.map(({ snapshot }) => snapshot.name)).toEqual(names)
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
