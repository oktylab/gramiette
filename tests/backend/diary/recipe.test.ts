import { describe, expect, assert } from 'vitest'
import type { Sent } from '@/shared/core/endpoint'
import { diaryEntries, type Entry, type Unpacked } from '@/shared/schemas/diary/diaryEntries'
import { foods, type RecipeFood } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import { record, EGG, plain } from '../../plugins/builders/foods'
import { amountsOf, energyFor, grams, portions, undoOf } from '../../plugins/builders/recipes'
import { diary, type DiaryDay } from '@/shared/schemas/diary/diary'
import { it as base } from '../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Input = Sent<typeof diaryEntries.add>['body']

type Lunch = DiaryDay['meals'][number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('date', '2026-12-07')
  .extend('rice', ({ app }) => app.stored(plain('r', 'Rice', 130)))
  .extend('egg', ({ app }) => app.stored(EGG))
  .extend('saveRecipe', ({ app }) => async (body: Sent<typeof recipes.add>['body']): Promise<string> => {
    return (await app.ask(recipes.add, { body })).item.id
  })
  .extend('chili', async ({ app, rice, saveRecipe }) => {
    const beans = await app.stored(plain('b', 'Beans', 110))
    return saveRecipe({ name: 'Rice and beans', servings: 4, ingredients: [grams(rice, 600), grams(beans, 400)] })
  })
  .extend('eat', ({ app, date }) => async (entry: Partial<Input>): Promise<Entry> => {
    const body = { date, mealSlot: 'lunch', amount: 1, unit: 'serving', sourceKind: 'recipe' as const, ...entry }
    return (await app.ask(diaryEntries.add, { body })).item
  })
  .extend('quick', ({ eat }) => (name: string): Promise<Entry> => {
    return eat({ custom: { name, nutrients: { energy: 10 } }, sourceKind: 'custom' })
  })
  .extend('lunch', ({ app, date: today }) => async (date = today): Promise<Lunch> => {
    const { meals } = await app.ask(diary.get, { params: { date } })
    const found = meals.find(({ id }) => id === 'lunch')
    assert(found, 'there is always a lunch')
    return found
  })
  .extend('unpack', ({ app }) => ({ id }: Entry): Promise<Unpacked> => {
    return app.ask(diaryEntries.unpack, { params: { id } })
  })
  .extend('addEaten', ({ app }) => async (name: string, eaten: Entry[]): Promise<RecipeFood> => {
    return (await app.ask(recipes.addEaten, { body: { name, entryIds: eaten.map(({ id }) => id) } })).item
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a recipe in the diary', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens into its ingredients, and closes again with the numbers it was logged with', async ({
    app,
    rice,
    egg,
    chili,
    eat,
    quick,
    lunch,
    unpack,
  }) => {
    await quick('Before')
    const entry = await eat({ foodId: chili, amount: 2, note: 'at work', estimated: true })
    await quick('After')
    const before = await lunch()
    expect(before.subtotal.totals.energy).toBeCloseTo(630)
    const undo = undoOf(await unpack(entry))
    const open = await lunch()
    expect(amountsOf(open.entries)).toEqual(['Before 1 serving', 'Rice 300 g', 'Beans 200 g', 'After 1 serving'])
    expect(open.entries[1]).toMatchObject({ foodId: rice, note: 'at work', estimated: true })
    expect(open.entries[2]?.note).toBeNull()
    expect(open.subtotal.totals.energy, 'the day adds up to the same').toBeCloseTo(630)

    const other = { name: 'Rice and beans', servings: 1, ingredients: [portions(egg, 1)] }
    await app.ask(recipes.save, { params: { id: chili }, body: other })
    await app.ask(diaryEntries.pack, { body: undo })
    const plain = (entries: Entry[]): Entry[] => entries.map((each) => ({ ...each, position: 0, updatedAt: '' }))
    const after = await lunch()
    expect(plain(after.entries), 'the very entry').toEqual(plain(before.entries))
    expect(after.subtotal).toEqual(before.subtotal)
    expect(await app.refusal(diaryEntries.pack, { body: undo }), 'once').toBe('not_found')
    expect((await lunch()).entries).toHaveLength(3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens by the weight or the portions that were eaten, one level at a time', async ({
    app,
    rice,
    egg,
    chili,
    saveRecipe,
    eat,
    lunch,
    unpack,
  }) => {
    const opened = async (entry: Entry): Promise<string[]> => amountsOf((await unpack(entry)).entries)
    expect(await opened(await eat({ foodId: chili, amount: 100, unit: 'g' })), 'by weight').toEqual([
      'Rice 60 g',
      'Beans 40 g',
    ])
    const eggs = [portions(egg, 6)]
    const omelette = await saveRecipe({ name: 'Omelette', servings: 3, ingredients: eggs })
    const slice = await unpack(await eat({ foodId: omelette, amount: 1.5 }))
    expect(
      slice.entries.map(({ amount, nutrients }) => [amount, nutrients.energy]),
      'without a weight',
    ).toEqual([[3, 210]])

    const bowl = await saveRecipe({ name: 'Bowl', servings: 2, ingredients: [grams(chili, 500), ...eggs] })
    const { entries } = await unpack(await eat({ foodId: bowl, date: '2026-12-08' }))
    expect(entries.map(({ name, amount, foodId }) => [name, amount, foodId])).toEqual([
      ['Rice and beans', 250, chili],
      ['Egg', 3, egg],
    ])
    for (const inner of entries.filter(({ foodId }) => foodId === chili)) await unpack(inner)
    expect(amountsOf((await lunch('2026-12-08')).entries)).toEqual(['Rice 150 g', 'Beans 100 g', 'Egg 3 serving'])

    const eaten = await eat({ foodId: chili, amount: 500, unit: 'g' })
    const fried = { name: 'Fried rice', servings: 4, ingredients: [grams(rice, 600), ...eggs] }
    await app.ask(recipes.save, { params: { id: chili }, body: fried })
    expect(await opened(eaten), 'a recipe that lost its weight goes by the portion of then').toEqual([
      'Rice 300 g',
      'Egg 3 serving',
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('closes when the recipe is gone, and nothing opens or closes that cannot', async ({
    app,
    rice,
    chili,
    egg,
    saveRecipe,
    eat,
    quick,
    lunch,
    unpack,
  }) => {
    const entry = await eat({ foodId: chili })
    const undo = undoOf(await unpack(entry))
    const stays = await quick('Stays')
    const { entries } = await lunch()
    const { was, entryIds } = undo
    const wrong: Record<string, [object, string]> = {
      'without its foods': [{ was, entryIds: [] }, 'invalid_input'],
      'less than nothing': [{ was: { ...was, amount: -1 }, entryIds }, 'invalid_input'],
      'words for numbers': [
        { was: { ...was, snapshot: { ...was.snapshot, nutrients: { energy: 'a lot' } } }, entryIds },
        'invalid_input',
      ],
      'as another entry': [{ was: { ...was, id: stays.id }, entryIds }, 'meal_changed'],
      'a volume of what is weighed': [{ was: { ...was, unit: 'ml' }, entryIds }, 'needs_density'],
      'a portion the recipe did not have': [{ was: { ...was, unit: 'serving:odd' }, entryIds }, 'no_serving'],
      'a unit nobody knows': [{ was: { ...was, unit: 'stones' }, entryIds }, 'unknown_unit'],
    }
    for (const [what, [body, code]] of Object.entries(wrong))
      expect.soft(await app.refusal(diaryEntries.pack, { body }), what).toBe(code)
    expect((await lunch()).entries, 'nothing of it changed the day').toEqual(entries)

    await app.ask(foods.remove, { params: { id: chili } })
    await app.ask(diaryEntries.pack, { body: undo })
    expect((await lunch()).entries).toMatchObject([
      { id: entry.id, name: 'Rice and beans', foodId: chili },
      { id: stays.id },
    ])
    expect(amountsOf((await unpack(entry)).entries), 'an old day still knows it').toEqual(['Rice 150 g', 'Beans 100 g'])
    const food = await eat({ foodId: rice, amount: 100, unit: 'g', sourceKind: 'search' })
    expect(await app.refusal(diaryEntries.unpack, { params: { id: food.id } })).toBe('not_a_recipe')

    const eggs = [portions(egg, 6)]
    const omelette = await saveRecipe({ name: 'Omelette', servings: 3, ingredients: eggs })
    const slice = undoOf(await unpack(await eat({ foodId: omelette })))
    const inGrams = { ...slice, was: { ...slice.was, unit: 'g' } }
    expect(await app.refusal(diaryEntries.pack, { body: inGrams }), 'it has no weight').toBe('serving_basis')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a meal saved from what was eaten', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes in food by food, and counts as eaten here and there', async ({
    app,
    rice,
    chili,
    eat,
    quick,
    lunch,
    unpack,
    addEaten,
  }) => {
    const first = await quick('Soup')
    const dish = await eat({ foodId: chili })
    const last = await eat({ foodId: rice, amount: 150, unit: 'g', sourceKind: 'search' })
    const { entries } = await unpack(dish)
    const usual = await addEaten('  Usual lunch ', [last, ...entries, first])
    expect(usual).toMatchObject({ name: 'Usual lunch', recipe: { servings: 1, split: true } })
    expect(energyFor(usual)).toBeCloseTo(10 + 305 + 195)
    const inside = usual.recipe.ingredients.map(({ snapshot, amount }) => `${snapshot.name} ${amount}`)
    expect(inside, 'in the order they are shown in').toEqual(['Soup 1', 'Rice 150', 'Beans 100', 'Rice 150'])
    expect((await lunch()).entries.map(({ partOf }) => partOf)).toEqual(Array(4).fill(usual.id))

    const logged = async (id: string): Promise<Entry[]> => {
      const body = { date: '2026-12-12', mealSlot: 'lunch' }
      return (await app.ask(recipes.logFoods, { params: { id }, body })).items
    }
    const again = await logged(usual.id)
    expect((await lunch('2026-12-12')).entries).toMatchObject(again)
    expect(again[0]).toMatchObject({
      name: 'Soup',
      position: 0,
      partOf: usual.id,
      foodId: null,
      sourceKind: 'recipe',
      nutrients: { energy: 10 },
    })
    expect(again[3]).toMatchObject({ name: 'Rice', position: 3 })
    const { items } = await app.ask(foods.own, {})
    const lately = { amount: 1, unit: 'serving:portion', mealSlot: 'lunch' }
    expect(items.find(({ id }) => id === usual.id)?.last).toEqual(lately)
    expect(amountsOf(await logged(chili)), 'one portion of any recipe').toEqual(['Rice 150 g', 'Beans 100 g'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is still on its entries when it is deleted, and again when it comes back', async ({
    app,
    quick,
    lunch,
    addEaten,
  }) => {
    const { id } = await addEaten('Soup day', [await quick('Soup'), await quick('Bread')])
    const [list, before] = [await app.ask(foods.own, {}), await lunch()]
    await app.ask(foods.remove, { params: { id } })
    expect(await app.ask(foods.own, {})).toEqual({ items: [] })
    expect((await lunch()).entries).toEqual(before.entries)
    await app.ask(foods.restore, { params: { id } })
    expect(await app.ask(foods.own, {})).toEqual(list)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what is not known, and is refused when it cannot be', async ({
    app,
    date,
    chili,
    eat,
    quick,
    lunch,
    addEaten,
  }) => {
    const sauce = await app.stored(record({ sourceId: 's', name: 'Sauce', nutrients: { fat: 1 } }))
    const silent = await eat({ foodId: sauce, amount: 100, unit: 'g', sourceKind: 'search' })
    const olives = await addEaten('Lunch', [await quick('Olives'), silent])
    expect(energyFor(olives)).toBeCloseTo(10)
    expect(olives.nutrientFlags).toMatchObject({ energy: 'partial' })

    const nobody = '00000000-0000-4000-8000-000000000000'
    const wrong: Record<string, [object, string]> = {
      'an entry that is not there': [{ entryIds: [nobody] }, 'not_found'],
      'no entries': [{ entryIds: [] }, 'invalid_input'],
      'too many': [{ entryIds: Array(61).fill(nobody) }, 'invalid_input'],
      'no name': [{ name: '  ' }, 'invalid_input'],
      'too long a name': [{ name: 'x'.repeat(121) }, 'invalid_input'],
    }
    for (const [what, [body, code]] of Object.entries(wrong)) {
      const whole = { name: 'Lunch', entryIds: [silent.id], ...body }
      expect.soft(await app.refusal(recipes.addEaten, { body: whole }), what).toBe(code)
    }
    const { entries } = await lunch()
    const logged = {
      [chili]: ['brunch', 'unknown_meal'],
      [nobody]: ['lunch', 'not_found'],
      'not-an-id': ['lunch', 'not_found'],
    }
    for (const [id, [mealSlot, code]] of Object.entries(logged))
      expect.soft(await app.refusal(recipes.logFoods, { params: { id }, body: { date, mealSlot } }), id).toBe(code)
    expect((await lunch()).entries).toEqual(entries)
  })
})
