import { describe, expect } from 'vitest'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { foods } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { EGG } from '../../../plugins/builders/foods'
import { grams, portions } from '../../../plugins/builders/recipes'
import { it as base } from './RecipeService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('stored', ({ app }) => async (): Promise<object[]> => {
    const { items } = await app.ask(foods.own, {})
    return items.map(({ recipe, nutrients, nutrientFlags, servings }) => ({
      recipe,
      nutrients,
      nutrientFlags,
      servings,
    }))
  })
  .extend('anew', ({ app }) => async (): Promise<object[]> => {
    const made: object[] = []
    for (const { name, icon, recipe: old } of (await app.ask(foods.own, {})).items) {
      const ingredients = old?.ingredients.map(({ snapshot: kept, ...line }) => ({ ...line, kept })) ?? []
      const { item } = await app.ask(recipes.add, { body: { name, icon, servings: 1, ...old, ingredients } })
      await app.ask(foods.remove, { params: { id: item.id } })
      const { recipe, nutrients, nutrientFlags, servings } = item
      made.push({ recipe, nutrients, nutrientFlags, servings })
    }
    return made
  })
  .extend('menu', async ({ add, tomato, pasta, milk }) => {
    const sauce = await add('Sauce', [grams(tomato, 500), { foodId: milk, amount: 100, unit: 'ml' }])
    const dish = await add('Dish', [grams(pasta, 100), grams(sauce.id, 250)], { servings: 3, cookedWeightG: 400 })
    await add('Menu', [portions(dish.id, 2), grams(sauce.id, 50)])
    return { sauce, dish }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the numbers of a recipe are those of a new one with the same foods', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('when it is made and after a recipe inside it changes', async ({ app, menu, tomato, change, stored, anew }) => {
    expect(await stored()).toHaveLength(3)
    expect(await stored()).toEqual(await anew())
    await change(menu.sauce.id, 'Red sauce', [grams(tomato, 100)], 2)
    expect(await stored()).toEqual(await anew())
    await change(menu.sauce.id, 'Eggs', [portions(await app.stored(EGG), 4)], 2)
    expect(await stored()).toEqual(await anew())
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('when it is made of what was eaten, and after an import', async ({ app, menu, stored, anew }) => {
    const body = { date: '2026-12-07', mealSlot: 'lunch', foodId: menu.dish.id, amount: 1, unit: 'serving' }
    const { item: entry } = await app.ask(diaryEntries.add, { body })
    await app.ask(recipes.addEaten, { body: { name: 'Again', entryIds: [entry.id] } })
    expect(await stored()).toHaveLength(4)
    expect(await stored()).toEqual(await anew())
    const file: unknown = JSON.parse((await app.file(dataFiles.export, {})).text)
    await app.ask(dataFiles.import, { body: file })
    expect(await stored()).toEqual(await anew())
  })
})
