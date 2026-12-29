import { describe, expect } from 'vitest'
import { diaryEntries } from '@/contracts/diaryEntries'
import { recipes } from '@/contracts/recipes'
import { grams, part } from '../../plugins/builders/recipes'
import { it } from '../../plugins/it/recipes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get and change, once a food in it was corrected', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows one number on its page and after a new name', async ({ app, bread }) => {
    const { id, ingredients, nutrition } = await bread()
    const [flour] = ingredients
    const kept = { foodId: flour?.foodId, kept: flour?.snapshot, amount: 400, unit: 'g' }
    const body = { name: 'Bread 2', servings: 2, ingredients: [kept] }
    const { recipe: saved } = await app.ask(recipes.change, { params: { id }, body })

    expect(nutrition.perServing.energy).toBeCloseTo(500)
    expect(saved).toMatchObject({ name: 'Bread 2', ingredients: [{ foodId: flour?.foodId }] })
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
    const [before] = (await read(id)).ingredients
    await change(sauce.id, 'Sauce', [grams(tomato, 50), grams(pasta, 50)])
    const ingredients = [{ ...part(sauce.id, 100), kept: before?.snapshot }]
    const { recipe: saved } = await app.ask(recipes.change, {
      params: { id },
      body: { name: 'Pasta', servings: 1, ingredients },
    })
    expect(saved.nutrition.total.energy).toBeCloseTo(185)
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
      { ...undo, recipe: { ...undo.recipe, servings: 0 } },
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
    const [, left] = (await read(id)).ingredients
    const copy = { foodId: null, kept: left?.snapshot, amount: 500, unit: 'g' }
    const body = { name: 'Dish 2', servings: 1, ingredients: [grams(pasta, 100), copy] }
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
