import { describe, expect } from 'vitest'
import { diary } from '@/shared/schemas/diary/diary'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { foods } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import { EGG } from '../../../plugins/builders/foods'
import { recipeWeight } from '@/shared/calculations/foods/recipeSums'
import { energyFor, grams, portions } from '../../../plugins/builders/recipes'
import { it } from './RecipeService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add and save, with a recipe in it', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts for the amount used, by weight or by portion', async ({ tomato, pasta, add }) => {
    const sauce = await add('Sauce', [grams(tomato, 500)], { servings: 4 })
    const dish = await add('Pasta with sauce', [grams(pasta, 100), grams(sauce.id, 250)])
    expect(energyFor(dish)).toBeCloseTo(350 + 50)
    expect(recipeWeight(dish)).toBeCloseTo(350)
    expect(dish.recipe.ingredients[1]).toMatchObject({
      foodId: sauce.id,
      snapshot: { name: 'Sauce' },
      amount: 250,
      unit: 'g',
    })
    const byPortion = await add('By portion', [portions(sauce.id, 2)])
    expect(energyFor(byPortion)).toBeCloseTo(50)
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
    const dish = await add('Dish', [grams(pasta, 100), grams(sauce.id, 250)])
    const menu = await add('Menu', [portions(dish.id, 1), grams(sauce.id, 100)])
    expect(energyFor(menu)).toBeCloseTo(400 + 20)

    await change(sauce.id, 'Red sauce', [grams(tomato, 400), grams(pasta, 100)])

    expect(await energyOf(dish.id)).toBeCloseTo(350 + 215)
    expect(await energyOf(menu.id)).toBeCloseTo(565 + 86)
    expect((await read(menu.id)).recipe.ingredients.map(({ snapshot }) => snapshot.name)).toEqual(['Dish', 'Red sauce'])
    const { items } = await app.ask(foods.list, { query: { q: 'menu' } })
    expect(items[0]?.nutrients).toEqual((await read(menu.id)).nutrients)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves what was eaten as it was logged', async ({ app, tomato, pasta, add, change, energyOf }) => {
    const date = '2026-11-02'
    const sauce = await add('Sauce', [grams(tomato, 500)])
    const dish = await add('Dish', [grams(sauce.id, 500)])
    await app.ask(diaryEntries.add, {
      body: { date, mealSlot: 'lunch', foodId: dish.id, amount: 1, unit: 'serving', sourceKind: 'recipe' },
    })
    await change(sauce.id, 'Sauce', [grams(pasta, 500)])
    expect(await energyOf(dish.id)).toBeCloseTo(1750)
    const { totals } = await app.ask(diary.get, { params: { date } })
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
    const sauce = await add('Sauce', [grams(tomato, 500)], { servings: 4 })
    const dish = await add('Dish', [grams(sauce.id, 250)])
    const egg = await app.stored(EGG)
    await change(sauce.id, 'Sauce', [{ foodId: egg, amount: 2, unit: 'serving' }], 4)
    expect((await read(dish.id)).recipe.ingredients[0]).toMatchObject({ amount: 2, unit: 'serving' })
    expect(await energyOf(dish.id)).toBeCloseTo(70)
    const body = { name: 'X', servings: 1, ingredients: [grams(sauce.id, 100)] }
    expect(await app.refusal(recipes.add, { body })).toBe('serving_basis')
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
    const b = await add('B', [grams(a.id, 100)])
    const c = await add('C', [grams(b.id, 100)])
    for (const inner of [a, b, c]) {
      const body = { name: 'A', servings: 1, ingredients: [grams(tomato, 50), grams(inner.id, 10)] }
      expect(await app.refusal(recipes.save, { params: { id: a.id }, body })).toBe('recipe_loop')
    }
    expect(await read(a.id)).toEqual(a)
    const twice = await change(c.id, 'C', [grams(a.id, 100), grams(b.id, 100)])
    expect(energyFor(twice)).toBeCloseTo(40)
  })
})
