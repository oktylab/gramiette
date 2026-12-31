import { eq, sql } from 'drizzle-orm'
import { describe, expect } from 'vitest'
import { ZodError } from 'zod'
import { foods } from '@/backend/database/tables/foods'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { TransferRepository } from '@/backend/repositories/profile/TransferRepository'
import { recipeRow } from '@/backend/utils/foods/recipeRow'
import { ingredient, recipeOf } from '../../../plugins/builders/recipes'
import { it as base } from '../../../plugins/it/scope'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('soup', () => recipeOf({ ingredients: [ingredient('Peas', 80, 300, { foodId: null })] }).recipe)
  .extend('add', ({ scope, userId, soup }) => (over: object): Promise<void> => {
    const row = { ...recipeRow({ name: 'Soup', recipe: soup }), sourceId: 'soup', createdBy: userId }
    return scope.use(TransferRepository).add('foods', [{ ...row, ...over }])
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the column of a recipe', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a recipe as it was given', async ({ scope, userId, soup, add }) => {
    await add({})
    expect(await scope.use(FoodRepository).listRecipes(userId)).toMatchObject([{ name: 'Soup', recipe: soup }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[string, object]>([
    ['for nobody', { servings: 0 }],
    ['that weighs less than nothing', { cookedWeightG: -1 }],
    ['without a list of foods', { ingredients: null }],
    ['with a food of no amount', { ingredients: [{ ...ingredient('Peas', 80, 0), foodId: null }] }],
    ['with a food without its copy', { ingredients: [{ foodId: null, amount: 1, unit: 'g' }] }],
  ])('refuses a recipe %s', async ([, wrong], { soup, add }) => {
    await expect(add({ recipe: { ...soup, ...wrong } })).rejects.toBeInstanceOf(ZodError)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a recipe without foods, and foods in what is no recipe', async ({ add }) => {
    await expect(add({ recipe: null })).rejects.toMatchObject({ cause: { constraint: 'foods_recipe_ck' } })
    await expect(add({ source: 'user' })).rejects.toMatchObject({ cause: { constraint: 'foods_recipe_ck' } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses to read one that somebody wrote past its shape', async ({ scope, userId, add }) => {
    await add({})
    await scope.db
      .update(foods)
      .set({ recipe: sql`jsonb_set(recipe, '{servings}', '0')` })
      .where(eq(foods.createdBy, userId))
    await expect(scope.use(FoodRepository).listRecipes(userId)).rejects.toBeInstanceOf(ZodError)
  })
})
