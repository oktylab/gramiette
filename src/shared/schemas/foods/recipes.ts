import { z } from 'zod'
import { LETTERS, MOST_AMOUNT, MOST_INGREDIENTS, MOST_RECIPE_SERVINGS } from '@/shared/config/foods/limits'
import { endpoint } from '@/shared/core/endpoint'
import { AMOUNT_ERRORS } from '@/shared/enums/errors'
import { FoodSnapshot } from '@/shared/schemas/foods/food'
import { FOOD_ICONS } from '@/shared/enums/foodIcons'

import { Entry } from '@/shared/schemas/diary/diaryEntries'
import { CalendarDay } from '@/shared/schemas/profile/fields'
import { RecipeFood } from './foods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const IngredientInput = z
  .object({
    foodId: z.uuid().nullish(),
    amount: z.number().positive().max(MOST_AMOUNT),
    unit: z.string().max(64).min(1),
    kept: FoodSnapshot.nullish(),
  })
  .refine(({ foodId, kept }) => foodId || kept, 'An ingredient names a food or brings its copy')

export type IngredientInput = z.infer<typeof IngredientInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const RecipeInput = z.object({
  name: z.string().trim().max(LETTERS.recipeName).min(1),
  icon: z.enum(FOOD_ICONS).nullish(),
  notes: z.string().max(LETTERS.recipeNotes).nullish(),
  servings: z.number().positive().max(MOST_RECIPE_SERVINGS),
  cookedWeightG: z.number().positive().max(MOST_AMOUNT).nullish(),
  split: z.boolean().default(false),
  ingredients: z.array(IngredientInput).min(1).max(MOST_INGREDIENTS),
})

export type RecipeInput = z.infer<typeof RecipeInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const EatenInput = z.object({
  name: z.string().trim().max(LETTERS.recipeName).min(1),
  entryIds: z.array(z.uuid()).min(1).max(MOST_INGREDIENTS),
})

export type EatenInput = z.infer<typeof EatenInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const RecipePlaceInput = z.object({ date: CalendarDay, mealSlot: z.string().max(32).min(1) })

export type RecipePlaceInput = z.infer<typeof RecipePlaceInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const recipes = {
  add: endpoint({
    method: 'POST',
    path: '/api/v1/recipes',
    body: RecipeInput,
    answer: z.object({ item: RecipeFood }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_found', ...AMOUNT_ERRORS],
  }),
  addEaten: endpoint({
    method: 'POST',
    path: '/api/v1/recipes/add-eaten',
    body: EatenInput,
    answer: z.object({ item: RecipeFood }),
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  save: endpoint({
    method: 'PUT',
    path: '/api/v1/recipes/[id]',
    params: z.object({ id: z.guid('recipe not found') }),
    body: RecipeInput,
    answer: z.object({ item: RecipeFood }),
    errors: ['recipe_loop', 'invalid_json', 'invalid_input', 'not_found', ...AMOUNT_ERRORS],
  }),
  logFoods: endpoint({
    method: 'POST',
    path: '/api/v1/recipes/[id]/log-foods',
    params: z.object({ id: z.guid('recipe not found') }),
    body: RecipePlaceInput,
    answer: z.object({ items: z.array(Entry) }),
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unknown_meal'],
  }),
}
