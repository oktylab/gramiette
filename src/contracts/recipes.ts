import { z } from 'zod'
import { MOST_AMOUNT, MOST_RECIPE_SERVINGS } from '@/config/amounts'
import { LETTERS } from '@/config/letters'
import { endpoint } from '@/core/endpoint'
import { AMOUNT_ERRORS } from './amountErrors'
import { ById, CalendarDay } from './common'
import { LastUse } from './diaryEntries'
import { FoodSnapshot } from './foodSnapshot'
import { NutrientFlags, NutrientMap, Totals } from './nutrition'
import { above0, MealSlot, named, text, word } from './typed'

const MOST = { ingredients: 60, usedIn: 1000 }

const Ingredient = z.object({
  id: z.guid(),
  // one of the two, and none after that food or recipe was deleted
  foodId: z.guid().nullable(),
  ingredientRecipeId: z.guid().nullable(),
  name: z.string(),
  brand: z.string().nullable(),
  amount: z.number(),
  unit: z.string(),
  snapshot: FoodSnapshot,
})

const RecipeNutrition = z.object({
  total: NutrientMap,
  perServing: NutrientMap,
  flags: NutrientFlags,
  /** by nutrient, the number of ingredients that do not state it */
  missing: Totals.shape.missing,
  // grams; null when an ingredient has no weight, as a pill
  rawWeightG: z.number().nullable(),
  /** as it was weighed when done, else the raw one */
  weightG: z.number().nullable(),
})

export const Recipe = z.object({
  id: z.guid(),
  userId: z.guid(),
  name: z.string(),
  notes: z.string().nullable(),
  servings: z.number(),
  cookedWeightG: z.number().nullable(),
  ingredients: z.array(Ingredient),
  nutrition: RecipeNutrition,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})
export type Recipe = z.infer<typeof Recipe>

export const ListedRecipe = z.object({ ...Recipe.shape, last: LastUse.nullable() })
export type ListedRecipe = z.infer<typeof ListedRecipe>

const IngredientInput = z
  .object({
    foodId: z.uuid().nullish(),
    ingredientRecipeId: z.uuid().nullish(),
    amount: above0(MOST_AMOUNT),
    unit: word(40),
    /** of a line that is there already; a new one copies the food as it is today */
    kept: FoodSnapshot.nullish(),
  })
  .refine(
    ({ foodId, ingredientRecipeId }) => !foodId !== !ingredientRecipeId,
    'An ingredient is one food or one recipe',
  )
export type IngredientInput = z.infer<typeof IngredientInput>

export const RecipeInput = z.object({
  name: named(LETTERS.recipeName),
  notes: text(LETTERS.recipeNotes).nullish(),
  servings: above0(MOST_RECIPE_SERVINGS),
  cookedWeightG: above0(MOST_AMOUNT).nullish(),
  ingredients: z.array(IngredientInput).min(1).max(MOST.ingredients),
})
export type RecipeInput = z.infer<typeof RecipeInput>

// Entries of one meal that become a recipe.
export const EatenFoods = z.object({
  date: CalendarDay,
  mealSlot: MealSlot,
  entryIds: z.array(z.uuid()).min(1).max(MOST.ingredients),
})
export type EatenFoods = z.infer<typeof EatenFoods>

export const recipes = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/recipes',
    answer: z.object({ items: z.array(ListedRecipe) }),
    errors: [],
  }),
  create: endpoint({
    method: 'POST',
    path: '/api/v1/recipes',
    body: z.object({
      ...RecipeInput.shape,
      /** the entries it is made from; a portion of the recipe takes their place */
      replace: EatenFoods.optional(),
      /** undo of a deletion: what that answered */
      usedIn: z.array(z.uuid()).max(MOST.usedIn).optional(),
    }),
    answer: z.object({ recipe: Recipe }),
    status: 201,
    errors: [
      'invalid_json',
      'invalid_input',
      'not_found',
      'recipe_loop',
      'meal_changed',
      'unknown_meal',
      ...AMOUNT_ERRORS,
    ],
  }),
  get: endpoint({
    method: 'GET',
    path: '/api/v1/recipes/[id]',
    params: ById('recipe'),
    answer: z.object({ recipe: Recipe }),
    errors: ['not_found'],
  }),
  change: endpoint({
    method: 'PUT',
    path: '/api/v1/recipes/[id]',
    params: ById('recipe'),
    body: RecipeInput,
    answer: z.object({ recipe: Recipe }),
    errors: ['invalid_json', 'invalid_input', 'not_found', 'recipe_loop', ...AMOUNT_ERRORS],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/recipes/[id]',
    params: ById('recipe'),
    answer: z.object({
      ok: z.literal(true),
      /** the ingredients of other recipes that were this one; they keep their numbers */
      usedIn: z.array(z.guid()),
    }),
    errors: ['not_found'],
  }),
}
