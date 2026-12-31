import { describe, expect } from 'vitest'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { foods } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import { energyFor, grams } from '../../../plugins/builders/recipes'
import { it } from './RecipeService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get and save, once a food in it was corrected', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows one number on its page and after a new name', async ({ app, bread }) => {
    const loaf = await bread()
    const { id } = loaf
    const { ingredients } = loaf.recipe
    const [flour] = ingredients
    const kept = { foodId: flour?.foodId, kept: flour?.snapshot, amount: 400, unit: 'g' }
    const body = { name: 'Bread 2', servings: 2, ingredients: [kept] }
    const { item: saved } = await app.ask(recipes.save, { params: { id }, body })

    expect(energyFor(loaf)).toBeCloseTo(500)
    expect(saved).toMatchObject({ name: 'Bread 2', recipe: { ingredients: [{ foodId: flour?.foodId }] } })
    expect(energyFor(saved)).toBeCloseTo(500)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the new numbers when the food is chosen again', async ({ change, bread }) => {
    const { id, recipe } = await bread()
    const saved = await change(id, 'Bread', [grams(recipe.ingredients[0]?.foodId ?? '', 400)], 2)
    expect(energyFor(saved)).toBeCloseTo(700)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('still follows a recipe in it, whatever copy is sent along', async ({ app, tomato, pasta, add, change, read }) => {
    const sauce = await add('Sauce', [grams(tomato, 100)])
    const { id } = await add('Pasta', [grams(sauce.id, 100)])
    const [before] = (await read(id)).recipe.ingredients
    await change(sauce.id, 'Sauce', [grams(tomato, 50), grams(pasta, 50)])
    const ingredients = [{ ...grams(sauce.id, 100), kept: before?.snapshot }]
    const { item: saved } = await app.ask(recipes.save, {
      params: { id },
      body: { name: 'Pasta', servings: 1, ingredients },
    })
    expect(energyFor(saved)).toBeCloseTo(185)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('remove and restore', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is logged by the portion like a food, and leaves the lists when it is deleted', async ({ app, pasta, add }) => {
    const recipe = await add('Pasta', [grams(pasta, 100)], { servings: 4 })
    const params = { id: recipe.id }
    const body = { date: '2026-10-04', mealSlot: 'lunch', foodId: recipe.id, amount: 1, unit: 'serving' }
    const { item: entry } = await app.ask(diaryEntries.add, { body })
    expect(entry.nutrients.energy).toBeCloseTo(energyFor(recipe))
    const { items } = await app.ask(foods.own, {})
    expect(items[0]?.last).toEqual({ amount: 1, unit: 'serving:portion', mealSlot: 'lunch' })

    await app.ask(foods.remove, { params })
    expect(await app.ask(foods.own, {})).toEqual({ items: [] })
    const change = { name: 'Pasta', servings: 1, ingredients: [grams(pasta, 100)] }
    expect(await app.refusal(recipes.save, { params, body: change })).toBe('not_found')

    expect((await app.ask(foods.restore, { params })).item).toEqual(recipe)
    expect(await app.ask(foods.own, {})).toEqual({ items })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays in the recipe above it, which follows it again once it is back', async ({
    app,
    tomato,
    pasta,
    add,
    change,
    read,
    energyOf,
  }) => {
    const sauce = await add('Sauce', [grams(tomato, 500)])
    const dish = await add('Dish', [grams(pasta, 100), grams(sauce.id, 500)])
    await app.ask(foods.remove, { params: { id: sauce.id } })
    expect(await read(dish.id)).toEqual(dish)
    await change(dish.id, 'Dish 2', [grams(pasta, 100), grams(sauce.id, 500)])
    expect(await energyOf(dish.id)).toBeCloseTo(450)

    await app.ask(foods.restore, { params: { id: sauce.id } })
    await change(sauce.id, 'Sauce', [grams(tomato, 250), grams(pasta, 250)])
    expect(await energyOf(dish.id)).toBeCloseTo(350 + 925)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('cannot be put into itself while it is deleted', async ({ app, tomato, add }) => {
    const inner = await add('Inner', [grams(tomato, 100)])
    const outer = await add('Outer', [grams(inner.id, 50)])
    await app.ask(foods.remove, { params: { id: outer.id } })
    const body = { name: 'Inner', servings: 1, ingredients: [grams(outer.id, 10)] }
    expect(await app.refusal(recipes.save, { params: { id: inner.id }, body })).toBe('recipe_loop')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save, through the form of an own food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused, so that the numbers always follow the ingredients', async ({ app, tomato, add, read }) => {
    const recipe = await add('Sauce', [grams(tomato, 100)])
    const body = { name: 'Sauce', basisUnit: 'g' as const, nutrients: { energy: 1 } }
    expect(await app.refusal(foods.save, { params: { id: recipe.id }, body })).toBe('not_found')
    expect(await read(recipe.id)).toEqual(recipe)
  })
})
