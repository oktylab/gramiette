import { assert, describe, expect } from 'vitest'
import { diary } from '@/shared/schemas/diary/diary'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { foods, type RecipeFood } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import type { Sent } from '@/shared/core/endpoint'
import { plain } from '../../plugins/builders/foods'
import { energyFor, grams, portions, type SentIngredient } from '../../plugins/builders/recipes'
import { it as base } from '../../plugins/it/egg'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Input = Sent<typeof recipes.add>['body']

type Numbers = Pick<RecipeFood, 'recipe' | 'nutrients' | 'nutrientFlags' | 'servings'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('tomato', ({ app }) => app.stored(plain('t', 'Tomato', 20)))
  .extend('pasta', ({ app }) => app.stored(plain('p', 'Pasta', 350)))
  .extend('milk', ({ app }) => app.stored(plain('m', 'Milk', 64, { basisUnit: 'ml', density: 1.03 })))
  .extend('add', ({ app }) => {
    return async (name: string, ingredients: SentIngredient[], more: Partial<Input> = {}): Promise<RecipeFood> =>
      (await app.ask(recipes.add, { body: { name, servings: 1, ingredients, ...more } })).item
  })
  .extend('change', ({ app }) => {
    return async (id: string, name: string, ingredients: SentIngredient[], servings = 1): Promise<RecipeFood> =>
      (await app.ask(recipes.save, { params: { id }, body: { name, servings, ingredients } })).item
  })
  .extend('read', ({ app }) => async (id: string): Promise<RecipeFood> => {
    const { item } = await app.ask(foods.get, { params: { id } })
    const { recipe } = item
    assert(recipe, 'it was added as a recipe')
    return { ...item, recipe }
  })
  .extend(
    'energyOf',
    ({ read }) =>
      async (id: string): Promise<number> =>
        energyFor(await read(id)),
  )
  .extend('stored', ({ app }) => async (): Promise<Numbers[]> => {
    const { items } = await app.ask(foods.own, {})
    return items.flatMap(({ recipe, nutrients, nutrientFlags, servings }) =>
      recipe ? [{ recipe, nutrients, nutrientFlags, servings }] : [],
    )
  })
  .extend('anew', ({ app }) => async (): Promise<Numbers[]> => {
    const made: Numbers[] = []
    for (const { name, icon, recipe: old } of (await app.ask(foods.own, {})).items) {
      const ingredients = old?.ingredients.map(({ snapshot: kept, ...line }) => ({ ...line, kept })) ?? []
      const { item } = await app.ask(recipes.add, { body: { name, icon, servings: 1, ...old, ingredients } })
      await app.ask(foods.remove, { params: { id: item.id } })
      const { recipe, nutrients, nutrientFlags, servings } = item
      made.push({ recipe, nutrients, nutrientFlags, servings })
    }
    return made
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a recipe', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the numbers of its foods, by the portion and by the weight it has once it is cooked', async ({
    app,
    pasta,
    milk,
    add,
    change,
  }) => {
    const cream = { foodId: milk, amount: 300, unit: 'ml' }
    const dish = await add('Creamy pasta', [grams(pasta, 80), cream], { servings: 2 })
    expect(energyFor(dish, 2)).toBeCloseTo(280 + 192)
    expect(dish, '80 g and 300 ml of 1.03').toMatchObject({
      basisUnit: 'g',
      icon: 'noodles',
      nutrientFlags: { energy: 'calculated' },
      servings: [{ id: 'portion', quantity: 194.5, unit: 'g' }],
    })

    const thinner = await add('Pasta', [grams(pasta, 100)], { cookedWeightG: 250, notes: 'Salt the water' })
    expect(thinner.nutrients.energy, 'with its water').toBeCloseTo(140)
    expect(thinner.recipe).toMatchObject({ cookedWeightG: 250, notes: 'Salt the water' })
    const thicker = await add('Bread', [grams(pasta, 100)], { cookedWeightG: 50, icon: 'apple' })
    expect(thicker.nutrients.energy).toBeCloseTo(700)
    expect(thicker.icon, 'the picture that was chosen').toBe('apple')

    const changed = await change(thinner.id, 'Milk', [{ ...cream, amount: 250 }], 2)
    expect(changed).toMatchObject({ id: thinner.id, recipe: { servings: 2, cookedWeightG: null, notes: null } })
    expect(energyFor(changed, 2)).toBeCloseTo(160)
    const { items } = await app.ask(foods.own, {})
    expect(
      items.map(({ name }) => name),
      'the one changed last first',
    ).toEqual(['Milk', 'Bread', 'Creamy pasta'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what is not known, and has no weight when a food in it has none', async ({ app, tomato, egg, add }) => {
    const sauce = await app.stored(plain('s', 'Sauce', 100, { nutrients: { energy: 100, protein: 2 } }))
    const mixed = await add('Mixed', [grams(tomato, 100), grams(sauce, 100)])
    expect(mixed.nutrientFlags).toEqual({ energy: 'calculated', protein: 'partial' })
    const eggs = await add('Eggs', [portions(egg, 3), grams(tomato, 100)], { servings: 2 })
    expect(eggs).toMatchObject({ basisUnit: 'serving', servings: [{ quantity: 1, unit: 'serving' }] })
    expect(energyFor(eggs)).toBeCloseTo(115)
    const body = { name: 'X', servings: 1, ingredients: [grams(eggs.id, 100)] }
    expect(await app.refusal(recipes.add, { body }), 'so it goes nowhere by weight').toBe('serving_basis')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('inside others is counted by weight or by portion, and they follow it at every level', async ({
    app,
    tomato,
    pasta,
    add,
    change,
    read,
    energyOf,
  }) => {
    const sauce = await add('Sauce', [grams(tomato, 500)], { servings: 4 })
    const dish = await add('Dish', [grams(pasta, 100), grams(sauce.id, 250)])
    expect(energyFor(dish)).toBeCloseTo(350 + 50)
    expect(dish.servings[0]?.quantity).toBeCloseTo(350)
    const menu = await add('Menu', [portions(dish.id, 1), portions(sauce.id, 2)])
    expect(energyFor(menu)).toBeCloseTo(400 + 50)
    const date = '2026-11-02'
    const lunch = {
      date,
      mealSlot: 'lunch',
      foodId: menu.id,
      amount: 1,
      unit: 'serving',
      sourceKind: 'recipe',
    } as const
    await app.ask(diaryEntries.add, { body: lunch })

    await change(sauce.id, 'Red sauce', [grams(tomato, 400), grams(pasta, 100)], 4)
    expect(await energyOf(dish.id), '430 kcal in 500 g').toBeCloseTo(350 + 215)
    expect(await energyOf(menu.id)).toBeCloseTo(565 + 215)
    const inside = (await read(menu.id)).recipe.ingredients.map(({ snapshot }) => snapshot.name)
    expect(inside).toEqual(['Dish', 'Red sauce'])
    const { items } = await app.ask(foods.list, { query: { q: 'menu' } })
    expect(items[0]?.nutrients).toEqual((await read(menu.id)).nutrients)
    const { totals } = await app.ask(diary.get, { params: { date } })
    expect(totals.totals.energy, 'what was eaten stays as it was logged').toBeCloseTo(450)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps its share of one that has no weight any more, and of one that is deleted', async ({
    app,
    tomato,
    pasta,
    egg,
    add,
    change,
    read,
    energyOf,
  }) => {
    const sauce = await add('Sauce', [grams(tomato, 500)], { servings: 4 })
    const dish = await add('Dish', [grams(sauce.id, 250)])
    await change(sauce.id, 'Sauce', [portions(egg, 2)], 4)
    expect((await read(dish.id)).recipe.ingredients[0]).toMatchObject({ amount: 2, unit: 'serving' })
    expect(await energyOf(dish.id)).toBeCloseTo(70)

    const before = await read(dish.id)
    await app.ask(foods.remove, { params: { id: sauce.id } })
    expect(await read(dish.id)).toEqual(before)
    await change(dish.id, 'Dish 2', [grams(pasta, 100), portions(sauce.id, 2)])
    expect(await energyOf(dish.id)).toBeCloseTo(350 + 70)
    await app.ask(foods.restore, { params: { id: sauce.id } })
    await change(sauce.id, 'Sauce', [portions(egg, 4)], 4)
    expect(await energyOf(dish.id), 'followed again once it is back').toBeCloseTo(350 + 140)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes by the numbers its food had, until that food is chosen again', async ({
    app,
    tomato,
    pasta,
    add,
    change,
  }) => {
    const label = { name: 'Flour', basisUnit: 'g' as const, nutrients: { energy: 250 } }
    const { item: flour } = await app.ask(foods.add, { body: label })
    const { id, recipe } = await add('Bread', [grams(flour.id, 400)], { servings: 2 })
    await app.ask(foods.save, { params: { id: flour.id }, body: { ...label, nutrients: { energy: 350 } } })
    const kept = recipe.ingredients[0]?.snapshot
    const renamed = await change(id, 'Bread 2', [{ ...grams(flour.id, 400), kept }], 2)
    expect(energyFor(renamed)).toBeCloseTo(500)
    expect(renamed).toMatchObject({ name: 'Bread 2', recipe: { ingredients: [{ foodId: flour.id }] } })
    expect(energyFor(await change(id, 'Bread', [grams(flour.id, 400)], 2))).toBeCloseTo(700)

    const sauce = await add('Sauce', [grams(tomato, 100)])
    const dish = await add('Dish', [grams(sauce.id, 100)])
    await change(sauce.id, 'Sauce', [grams(tomato, 50), grams(pasta, 50)])
    const old = { ...grams(sauce.id, 100), kept: dish.recipe.ingredients[0]?.snapshot }
    expect(energyFor(await change(dish.id, 'Dish', [old])), 'a recipe in it is always as it is now').toBeCloseTo(185)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the numbers a new one with the same foods would have, whatever happened to it', async ({
    app,
    tomato,
    pasta,
    milk,
    egg,
    add,
    change,
    stored,
    anew,
  }) => {
    const sauce = await add('Sauce', [grams(tomato, 500), { foodId: milk, amount: 100, unit: 'ml' }])
    const dish = await add('Dish', [grams(pasta, 100), grams(sauce.id, 250)], { servings: 3, cookedWeightG: 400 })
    await add('Menu', [portions(dish.id, 2), grams(sauce.id, 50)])
    const eaten = { date: '2026-12-07', mealSlot: 'lunch', foodId: dish.id, amount: 1, unit: 'serving' }
    const { item: entry } = await app.ask(diaryEntries.add, { body: eaten })
    await app.ask(recipes.addEaten, { body: { name: 'Again', entryIds: [entry.id] } })
    expect(await stored()).toHaveLength(4)
    expect(await stored(), 'as they were made').toEqual(await anew())
    await change(sauce.id, 'Red sauce', [grams(tomato, 100)], 2)
    expect(await stored(), 'one inside them changed').toEqual(await anew())
    await change(sauce.id, 'Eggs', [portions(egg, 4)], 2)
    expect(await stored(), 'one inside them lost its weight').toEqual(await anew())
    const { text } = await app.file(dataFiles.export, {})
    await app.ask(dataFiles.import, { body: new Blob([text]) })
    expect(await stored(), 'after a backup').toEqual(await anew())
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is logged like a food, and leaves the lists when it is deleted until it comes back', async ({
    app,
    pasta,
    add,
  }) => {
    const recipe = await add('Pasta', [grams(pasta, 100)], { servings: 4 })
    const params = { id: recipe.id }
    const body = { date: '2026-10-04', mealSlot: 'lunch', foodId: recipe.id, amount: 1, unit: 'serving' }
    const { item: entry } = await app.ask(diaryEntries.add, { body })
    expect(entry.nutrients.energy).toBeCloseTo(87.5)
    const { items } = await app.ask(foods.own, {})
    expect(items[0]?.last).toEqual({ amount: 1, unit: 'serving:portion', mealSlot: 'lunch' })
    await app.ask(foods.remove, { params })
    expect(await app.ask(foods.own, {})).toEqual({ items: [] })
    const change = { name: 'Pasta', servings: 1, ingredients: [grams(pasta, 100)] }
    expect(await app.refusal(recipes.save, { params, body: change })).toBe('not_found')
    expect((await app.ask(foods.restore, { params })).item).toEqual(recipe)
    expect(await app.ask(foods.own, {})).toEqual({ items })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a recipe that cannot be', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused when it would contain itself, at any depth, also one that is deleted', async ({
    app,
    tomato,
    add,
    change,
    read,
  }) => {
    const a = await add('A', [grams(tomato, 100)])
    const b = await add('B', [grams(a.id, 100)])
    const c = await add('C', [grams(b.id, 100)])
    const loop = async (inner: RecipeFood): Promise<string> => {
      const body = { name: 'A', servings: 1, ingredients: [grams(tomato, 50), grams(inner.id, 10)] }
      return app.refusal(recipes.save, { params: { id: a.id }, body })
    }
    for (const inner of [a, b, c]) expect.soft(await loop(inner), inner.name).toBe('recipe_loop')
    const twice = await change(c.id, 'C', [grams(a.id, 100), grams(b.id, 100)])
    expect(energyFor(twice), 'one that is in it twice is no loop').toBeCloseTo(40)
    await app.ask(foods.remove, { params: { id: c.id } })
    expect(await loop(c), 'it may come back').toBe('recipe_loop')
    expect(await read(a.id)).toEqual(a)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused when a part of it is wrong, and nothing is added or changed', async ({
    app,
    tomato,
    pasta,
    egg,
    add,
    read,
  }) => {
    const recipe = await add('Pasta', [grams(pasta, 100)])
    const of = (foodId: string | null, unit: string, amount = 1): object => ({
      ingredients: [{ foodId, amount, unit }],
    })
    const wrong: Record<string, [object, string]> = {
      'no name': [{ name: ' ' }, 'invalid_input'],
      'no portions': [{ servings: 0 }, 'invalid_input'],
      'more than 100 portions': [{ servings: 101 }, 'invalid_input'],
      'no ingredients': [{ ingredients: [] }, 'invalid_input'],
      'a weight of nothing': [{ cookedWeightG: 0 }, 'invalid_input'],
      'an ingredient that is nothing': [of(null, 'g'), 'invalid_input'],
      'none of a food': [of(tomato, 'g', 0), 'invalid_input'],
      'a food that is not there': [of('00000000-0000-4000-8000-000000000000', 'g'), 'not_found'],
      'pasta by the cup': [of(pasta, 'cup'), 'needs_density'],
      'pasta by the portion': [of(pasta, 'serving'), 'no_serving'],
      'pasta by the pack': [of(pasta, 'package'), 'no_serving'],
      'pasta by the handful': [of(pasta, 'handful'), 'unknown_unit'],
      'an egg by weight': [of(egg, 'g'), 'serving_basis'],
    }
    const params = { id: recipe.id }
    for (const [what, [part, code]] of Object.entries(wrong)) {
      const body = { name: 'Bad', servings: 1, ingredients: [grams(tomato, 1)], ...part }
      expect.soft(await app.refusal(recipes.add, { body }), what).toBe(code)
      expect.soft(await app.refusal(recipes.save, { params, body }), what).toBe(code)
    }
    const typed = { name: 'Pasta', basisUnit: 'g' as const, nutrients: { energy: 1 } }
    const asFood = await app.refusal(foods.save, { params, body: typed })
    expect(asFood, 'numbers of its own would not follow its foods').toBe('not_found')
    expect((await app.ask(foods.own, {})).items).toHaveLength(1)
    expect(await read(recipe.id)).toEqual(recipe)
  })
})
