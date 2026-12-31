import { assert } from 'vitest'
import { foods, type RecipeFood } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import type { Sent } from '@/shared/core/endpoint'
import { plain } from '../../../plugins/builders/foods'
import { energyFor, grams, type SentIngredient } from '../../../plugins/builders/recipes'
import { isRecipe } from '@/shared/calculations/foods/recipeSums'
import { it as base } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Input = Sent<typeof recipes.add>['body']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('tomato', ({ app }) => app.stored(plain('t', 'Tomato', 20)))
  .extend('pasta', ({ app }) => app.stored(plain('p', 'Pasta', 350)))
  .extend('milk', ({ app }) => app.stored(plain('m', 'Milk', 64, { basisUnit: 'ml', density: 1.03 })))
  .extend(
    'add',
    ({ app }) =>
      async (name: string, ingredients: SentIngredient[], more: Partial<Input> = {}): Promise<RecipeFood> => {
        return (await app.ask(recipes.add, { body: { name, servings: 1, ingredients, ...more } })).item
      },
  )
  .extend(
    'change',
    ({ app }) =>
      async (id: string, name: string, ingredients: SentIngredient[], servings = 1): Promise<RecipeFood> => {
        return (await app.ask(recipes.save, { params: { id }, body: { name, servings, ingredients } })).item
      },
  )
  .extend('read', ({ app }) => async (id: string): Promise<RecipeFood> => {
    const { item } = await app.ask(foods.get, { params: { id } })
    assert(isRecipe(item), 'it was added as a recipe')
    return item
  })
  .extend('energyOf', ({ read }) => async (id: string): Promise<number> => {
    const recipe = await read(id)
    return energyFor(recipe, recipe.recipe.servings)
  })
  .extend('bread', ({ app, add, read }) => async (): Promise<RecipeFood> => {
    const label = { name: 'Flour', basisUnit: 'g' as const, nutrients: { energy: 250 } }
    const { item: food } = await app.ask(foods.add, { body: label })
    const { id } = await add('Bread', [grams(food.id, 400)], { servings: 2 })
    await app.ask(foods.save, { params: { id: food.id }, body: { ...label, nutrients: { energy: 350 } } })
    return read(id)
  })
