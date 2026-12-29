import { assert, describe, expect } from 'vitest'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { foods } from '@/contracts/foods'
import { type Recipe, recipes } from '@/contracts/recipes'
import { draftOf } from '@/features/library/recipe/draftStart'
import { draftInput, sumsOf } from '@/features/library/recipe/recipeDraft'
import { inputOf } from '@/features/library/recipe/recipeInput'
import type { Sent } from '@/core/endpoint'
import { EGG, plain } from '../../plugins/builders/foods'
import { grams, part, type SentIngredient } from '../../plugins/builders/recipes'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

type Input = Sent<typeof recipes.save>['body']

/**
 * `tomato`, `pasta`, `milk`: ids of foods with 20, 350 and 64 kcal; `add(name, ingredients, more)`: a new recipe of one
 * portion; `change(id, name, ingredients, servings)`: the changed one; `read(id)`: the one there is, and
 * `energyOf(id)`: the kcal of all of it; `bread()`: one for two, 400 g of a food of 250 kcal whose label says 350 now
 */
const it = base
  .extend('tomato', async ({ app: _app }) => {
    const [id = ''] = await stored(plain('t', 'Tomato', 20))
    return id
  })
  .extend('pasta', async ({ app: _app }) => {
    const [id = ''] = await stored(plain('p', 'Pasta', 350))
    return id
  })
  .extend('milk', async ({ app: _app }) => {
    const [id = ''] = await stored(plain('m', 'Milk', 64, { basisUnit: 'ml', density: 1.03 }))
    return id
  })
  .extend(
    'add',
    ({ app }) =>
      async (name: string, ingredients: SentIngredient[], more: Partial<Input> = {}): Promise<Recipe> => {
        return (await app.ask(recipes.save, { body: { name, servings: 1, ingredients, ...more } })).recipe
      },
  )
  .extend(
    'change',
    ({ app }) =>
      async (id: string, name: string, ingredients: SentIngredient[], servings = 1): Promise<Recipe> => {
        return (await app.ask(recipes.change, { params: { id }, body: { name, servings, ingredients } })).recipe
      },
  )
  .extend('read', ({ app }) => async (id: string): Promise<Recipe> => {
    return (await app.ask(recipes.get, { params: { id } })).recipe
  })
  .extend('energyOf', ({ read }) => async (id: string): Promise<number> => {
    return (await read(id)).nutrition.total.energy ?? NaN
  })
  .extend('bread', ({ app, add, read }) => async (): Promise<Recipe> => {
    const label = { name: 'Flour', basisUnit: 'g' as const, nutrients: { energy: 250 } }
    const { food } = await app.ask(foods.save, { body: label })
    const { id } = await add('Bread', [grams(food.id, 400)], { servings: 2 })
    await app.ask(foods.update, { params: { id: food.id }, body: { ...label, nutrients: { energy: 350 } } })
    return read(id)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists nothing when there is no recipe', async ({ app }) => {
    expect(await app.ask(recipes.list, {})).toEqual({ items: [] })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works its numbers out from the ingredients', async ({ pasta, milk, add }) => {
    const { nutrition } = await add('Creamy pasta', [grams(pasta, 80), { foodId: milk, amount: 300, unit: 'ml' }], {
      servings: 2,
    })
    // 80 g of 350 kcal and 300 ml of 64 kcal; the milk weighs 309 g
    expect(nutrition.total.energy).toBeCloseTo(280 + 192)
    expect(nutrition.perServing.energy).toBeCloseTo(236)
    expect(nutrition.rawWeightG).toBeCloseTo(389)
    expect(nutrition.weightG).toBeCloseTo(389)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the weight as cooked when it is given', async ({ pasta, add }) => {
    const recipe = await add('Pasta', [grams(pasta, 100)], { cookedWeightG: 250, notes: 'Salt the water' })
    expect(recipe).toMatchObject({ cookedWeightG: 250, notes: 'Salt the water' })
    expect(recipe.nutrition).toMatchObject({ rawWeightG: 100, weightG: 250 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses an ingredient that is both, neither, or not there', async ({ app, tomato, add }) => {
    const { id } = await add('A', [grams(tomato, 100)])
    const refusal = (ingredient: object): Promise<string> =>
      app.refusal(recipes.save, { body: { name: 'X', servings: 1, ingredients: [ingredient] } })
    expect(await refusal({ foodId: tomato, recipeId: id, amount: 1, unit: 'g' })).toBe('invalid_input')
    expect(await refusal({ foodId: null, recipeId: null, amount: 1, unit: 'g' })).toBe('invalid_input')
    expect(await refusal(part(id, 0))).toBe('invalid_input')
    expect(await refusal(part('00000000-0000-4000-8000-000000000000', 1))).toBe('not_found')
    expect(await refusal(grams('00000000-0000-4000-8000-000000000000', 1))).toBe('not_found')
    expect(await refusal(part(id, 1, 'ml'))).toBe('needs_density')
    expect((await app.ask(recipes.list, {})).items).toHaveLength(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['no name', { name: ' ' }],
    ['no portions', { servings: 0 }],
    ['more than 100 portions', { servings: 101 }],
    ['no ingredients', { ingredients: [] }],
    ['a weight of nothing', { cookedWeightG: 0 }],
  ] as const)('refuses %s', async ([, wrong], { app, tomato }) => {
    const body = { name: 'X', servings: 1, ingredients: [grams(tomato, 1)], ...wrong }
    expect(await app.refusal(recipes.save, { body })).toBe('invalid_input')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes the whole recipe, and shows the one changed last first', async ({ app, pasta, milk, add, change }) => {
    const first = await add('First', [grams(pasta, 100)], { cookedWeightG: 250, notes: 'x' })
    await add('Second', [grams(pasta, 100)])

    const changed = await change(first.id, 'Milk', [{ foodId: milk, amount: 250, unit: 'ml' }], 2)
    expect(changed).toMatchObject({ id: first.id, name: 'Milk', servings: 2, cookedWeightG: null, notes: null })
    expect(changed.nutrition.total.energy).toBeCloseTo(160)
    expect(changed.ingredients.map(({ snapshot }) => snapshot.name)).toEqual(['Milk'])

    const { items } = await app.ask(recipes.list, {})
    expect(items).toMatchObject([{ ...changed, last: null }, { name: 'Second' }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a unit the food does not have, and changes nothing', async ({ app, pasta, add, read }) => {
    const recipe = await add('Pasta', [grams(pasta, 100)])
    const body = { name: 'Bad', servings: 1, ingredients: [{ foodId: pasta, amount: 1, unit: 'cup' }] }
    expect(await app.refusal(recipes.change, { params: { id: recipe.id }, body })).toBe('needs_density')
    expect(await read(recipe.id)).toEqual(recipe)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get and change, once a food in it was corrected', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows one number on its page, in the editor and after a new name', async ({ app, bread }) => {
    const recipe = await bread()
    const draft = { ...draftOf(recipe), name: 'Bread 2' }
    const body = draftInput(draft)
    assert(body, 'the draft cannot be saved')
    const { recipe: saved } = await app.ask(recipes.change, { params: { id: recipe.id }, body })

    expect(recipe.nutrition.perServing.energy).toBeCloseTo(500)
    expect(sumsOf(draft)?.perServing.energy).toBeCloseTo(500)
    expect(saved).toMatchObject({ name: 'Bread 2', ingredients: [{ foodId: recipe.ingredients[0]?.foodId }] })
    expect(saved.nutrition.perServing.energy).toBeCloseTo(500)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the new numbers when the food is chosen again', async ({ change, bread }) => {
    const { id, ingredients } = await bread()
    const saved = await change(id, 'Bread', [grams(ingredients[0]?.foodId ?? '', 400)], 2)
    expect(saved.nutrition.perServing.energy).toBeCloseTo(700)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('still follows a recipe in it, whatever copy is sent along', async ({ app, tomato, pasta, add, change, read }) => {
    const sauce = await add('Sauce', [grams(tomato, 100)])
    const { id } = await add('Pasta', [part(sauce.id, 100)])
    const before = await read(id)
    await change(sauce.id, 'Sauce', [grams(tomato, 50), grams(pasta, 50)])
    const { recipe: saved } = await app.ask(recipes.change, { params: { id }, body: inputOf(before) })
    expect(saved.nutrition.total.energy).toBeCloseTo(185)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save and change, with a recipe in it', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts for the amount used, by weight or by portion', async ({ tomato, pasta, add }) => {
    // 500 g for 100 kcal, 4 portions
    const sauce = await add('Sauce', [grams(tomato, 500)], { servings: 4 })
    const dish = await add('Pasta with sauce', [grams(pasta, 100), part(sauce.id, 250)])
    expect(dish.nutrition.total.energy).toBeCloseTo(350 + 50)
    expect(dish.nutrition.weightG).toBeCloseTo(350)
    expect(dish.ingredients[1]).toMatchObject({
      foodId: null,
      recipeId: sauce.id,
      snapshot: { name: 'Sauce' },
      amount: 250,
      unit: 'g',
    })
    const byPortion = await add('By portion', [part(sauce.id, 2, 'serving')])
    expect(byPortion.nutrition.total.energy).toBeCloseTo(50)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows the inner recipe up through every level, name and numbers', async ({
    app,
    tomato,
    pasta,
    add,
    change,
    read,
    energyOf,
  }) => {
    const sauce = await add('Sauce', [grams(tomato, 500)])
    const dish = await add('Dish', [grams(pasta, 100), part(sauce.id, 250)])
    const menu = await add('Menu', [part(dish.id, 1, 'serving'), part(sauce.id, 100)])
    expect(menu.nutrition.total.energy).toBeCloseTo(400 + 20)

    await change(sauce.id, 'Red sauce', [grams(tomato, 400), grams(pasta, 100)])

    // 80 + 350 = 430 kcal in 500 g: 86 per 100 g
    expect(await energyOf(dish.id)).toBeCloseTo(350 + 215)
    expect(await energyOf(menu.id)).toBeCloseTo(565 + 86)
    expect((await read(menu.id)).ingredients.map(({ snapshot }) => snapshot.name)).toEqual(['Dish', 'Red sauce'])
    // the list says the same as the page
    const { items } = await app.ask(recipes.list, {})
    expect(items.find(({ id }) => id === menu.id)?.nutrition.total.energy).toBeCloseTo(651)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves what was eaten as it was logged', async ({ app, tomato, pasta, add, change, energyOf }) => {
    const date = '2026-11-02'
    const sauce = await add('Sauce', [grams(tomato, 500)])
    const dish = await add('Dish', [part(sauce.id, 500)])
    await app.ask(diaryEntries.add, {
      body: { date, mealSlot: 'lunch', recipeId: dish.id, amount: 1, unit: 'serving', sourceKind: 'recipe' },
    })
    await change(sauce.id, 'Sauce', [grams(pasta, 500)])
    expect(await energyOf(dish.id)).toBeCloseTo(1750)
    const { totals } = await app.ask(diary.day, { params: { date } })
    expect(totals.totals.energy).toBeCloseTo(100)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the share when the inner recipe no longer has a weight', async ({
    app,
    tomato,
    add,
    change,
    read,
    energyOf,
  }) => {
    // 4 portions of 125 g, and the dish takes two of them by weight
    const sauce = await add('Sauce', [grams(tomato, 500)], { servings: 4 })
    const dish = await add('Dish', [part(sauce.id, 250)])
    const [egg = ''] = await stored(EGG)
    // an egg has no weight here, so neither has the sauce: 2 eggs, 140 kcal, 4 portions
    await change(sauce.id, 'Sauce', [{ foodId: egg, amount: 2, unit: 'serving' }], 4)
    expect((await read(dish.id)).ingredients[0]).toMatchObject({ amount: 2, unit: 'serving' })
    expect(await energyOf(dish.id)).toBeCloseTo(70)
    // and nobody can take grams of it from now on
    const body = { name: 'X', servings: 1, ingredients: [part(sauce.id, 100)] }
    expect(await app.refusal(recipes.save, { body })).toBe('serving_basis')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses to contain itself, directly or further down, and changes nothing', async ({
    app,
    tomato,
    add,
    change,
    read,
  }) => {
    const a = await add('A', [grams(tomato, 100)])
    const b = await add('B', [part(a.id, 100)])
    const c = await add('C', [part(b.id, 100)])
    for (const inner of [a, b, c]) {
      const body = { name: 'A', servings: 1, ingredients: [grams(tomato, 50), part(inner.id, 10)] }
      expect(await app.refusal(recipes.change, { params: { id: a.id }, body })).toBe('recipe_loop')
    }
    expect(await read(a.id)).toEqual(a)
    // twice the same one is no loop
    const twice = await change(c.id, 'C', [part(a.id, 100), part(b.id, 100)])
    expect(twice.nutrition.total.energy).toBeCloseTo(40)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('remove and restore', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is logged by the portion like a food, until it is deleted', async ({ app, pasta, add }) => {
    const { id, nutrition } = await add('Pasta', [grams(pasta, 100)], { servings: 4 })
    const body = { date: '2026-10-04', mealSlot: 'lunch', recipeId: id, amount: 1, unit: 'serving' }
    const { entry } = await app.ask(diaryEntries.add, { body })
    expect(entry.nutrients.energy).toBeCloseTo(nutrition.perServing.energy ?? 0)
    const { items } = await app.ask(recipes.list, {})
    expect(items[0]?.last).toEqual({ amount: 1, unit: 'serving', mealSlot: 'lunch', at: entry.createdAt })

    const { undo } = await app.ask(recipes.remove, { params: { id } })
    expect(undo).toMatchObject({ entryIds: [entry.id], partIds: [] })
    expect(await app.refusal(recipes.get, { params: { id } })).toBe('not_found')
    expect(await app.refusal(diaryEntries.add, { body })).toBe('not_found')
    expect(await app.refusal(recipes.remove, { params: { id } })).toBe('not_found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes back from its deletion with the numbers it had', async ({ app, read, bread }) => {
    const recipe = await bread()
    const { undo } = await app.ask(recipes.remove, { params: { id: recipe.id } })
    await app.ask(recipes.restore, { body: undo })
    // pressed twice
    await app.ask(recipes.restore, { body: undo })
    expect(await read(recipe.id)).toEqual(recipe)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses to bring back what no deletion answered', async ({ app, pasta, add }) => {
    const { id } = await add('Pasta', [grams(pasta, 100)])
    const { undo } = await app.ask(recipes.remove, { params: { id } })
    for (const body of [
      {},
      { ...undo, recipe: { id } },
      { ...undo, recipe: { ...undo.recipe, id: 'x' } },
      { ...undo, recipe: { ...undo.recipe, ingredients: [{ amount: 1 }] } },
      { ...undo, entryIds: ['x'] },
    ])
      expect(await app.refusal(recipes.restore, { body })).toBe('invalid_input')
    expect(await app.ask(recipes.list, {})).toEqual({ items: [] })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('remove and restore, of a recipe in a recipe', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('deleted, it leaves the numbers; brought back, the outer recipe follows it again', async ({
    app,
    tomato,
    pasta,
    add,
    change,
    read,
    energyOf,
  }) => {
    const sauce = await add('Sauce', [grams(tomato, 500)])
    const dish = await add('Dish', [grams(pasta, 100), part(sauce.id, 500)])
    const { undo } = await app.ask(recipes.remove, { params: { id: sauce.id } })
    expect(await energyOf(dish.id)).toBeCloseTo(450)
    const left = (await read(dish.id)).ingredients[1]
    expect(left).toMatchObject({ foodId: null, recipeId: null, snapshot: { name: 'Sauce' } })

    await app.ask(recipes.restore, { body: undo })
    expect((await read(dish.id)).ingredients[1]?.recipeId).toBe(sauce.id)
    await change(sauce.id, 'Sauce', [grams(tomato, 250), grams(pasta, 250)])
    expect(await energyOf(dish.id)).toBeCloseTo(350 + 925)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('deleted, the outer recipe can still be changed and keeps it by its copy', async ({
    app,
    tomato,
    pasta,
    add,
    read,
  }) => {
    const sauce = await add('Sauce', [grams(tomato, 500)])
    const { id } = await add('Dish', [grams(pasta, 100), part(sauce.id, 500)])
    await app.ask(recipes.remove, { params: { id: sauce.id } })
    const body = { ...inputOf(await read(id)), name: 'Dish 2' }
    const { recipe } = await app.ask(recipes.change, { params: { id }, body })
    expect(recipe).toMatchObject({ name: 'Dish 2', ingredients: [{}, { snapshot: { name: 'Sauce' } }] })
    expect(recipe.nutrition.total.energy).toBeCloseTo(450)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not come back into a recipe that is in it by now', async ({ app, tomato, add }) => {
    const inner = await add('Inner', [grams(tomato, 100)])
    const outer = await add('Outer', [part(inner.id, 50)])
    const { undo } = await app.ask(recipes.remove, { params: { id: outer.id } })
    const other = await add('Other', [part(inner.id, 10)])
    const looped = { ...undo.recipe, ingredients: [{ ...undo.recipe.ingredients[0], recipeId: outer.id }] }
    expect(await app.refusal(recipes.restore, { body: { ...undo, recipe: looped } })).toBe('recipe_loop')
    expect((await app.ask(recipes.list, {})).items.map(({ id }) => id).sort()).toEqual([inner.id, other.id].sort())
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, change and remove', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['00000000-0000-4000-8000-000000000000', 'not-an-id'])(
    'finds nothing under the id %s',
    async (id, { app, tomato }) => {
      const params = { id }
      const body = { name: 'X', servings: 1, ingredients: [grams(tomato, 1)] }
      expect(await app.refusal(recipes.get, { params })).toBe('not_found')
      expect(await app.refusal(recipes.change, { params, body })).toBe('not_found')
      expect(await app.refusal(recipes.remove, { params })).toBe('not_found')
    },
  )
})
