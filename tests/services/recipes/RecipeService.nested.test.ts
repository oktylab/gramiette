import { describe, expect } from 'vitest'
import { diary } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { recipes } from '@/contracts/recipes'
import { EGG } from '../../plugins/builders/foods'
import { grams, part } from '../../plugins/builders/recipes'
import { it } from '../../plugins/it/recipes'
import { stored } from '../../plugins/person'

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
