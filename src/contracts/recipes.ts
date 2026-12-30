import { z } from 'zod'
import { MOST_AMOUNT, MOST_RECIPE_SERVINGS } from '@/config/amounts'
import { LETTERS } from '@/config/letters'
import { endpoint } from '@/core/endpoint'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { AMOUNT_ERRORS } from './amountErrors'
import { ById, CalendarDay, Done } from './common'
import { Entry, LastUse } from './diaryEntries'
import { FoodSnapshot } from './foodSnapshot'
import { NutrientFlags, NutrientMap, Totals } from './nutrition'
import { above0, MealSlot, named, text, word } from './typed'

const MOST_INGREDIENTS = 60

const Ingredient = z.object({
  // a food, a recipe, or neither: what is in no list, or what was deleted since
  foodId: z.guid().nullable(),
  recipeId: z.guid().nullable(),
  amount: z.number(),
  unit: z.string(),
  /** the numbers come from it, whatever became of the food */
  snapshot: FoodSnapshot,
})

const RecipeNutrition = z.object({
  total: NutrientMap,
  perServing: NutrientMap,
  flags: NutrientFlags,
  /** by nutrient, the number of ingredients that do not state it */
  missing: Totals.shape.missing,
  // grams; null when an ingredient has no weight, as one piece of something
  rawWeightG: z.number().nullable(),
  /** as it was weighed when done, else the raw one */
  weightG: z.number().nullable(),
})

const KeptRecipe = z.object({
  id: z.guid(),
  name: z.string(),
  /** the one that was chosen; null when its name says it */
  icon: z.enum(FOOD_ICONS).nullable(),
  notes: z.string().nullable(),
  servings: z.number(),
  cookedWeightG: z.number().nullable(),
  /** goes into the diary food by food, not as one line */
  split: z.boolean(),
  ingredients: z.array(Ingredient),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export const Recipe = z.object({ ...KeptRecipe.shape, nutrition: RecipeNutrition })
export type Recipe = z.infer<typeof Recipe>

export const ListedRecipe = z.object({ ...Recipe.shape, last: LastUse.nullable() })
export type ListedRecipe = z.infer<typeof ListedRecipe>

const IngredientInput = z
  .object({
    foodId: z.uuid().nullish(),
    recipeId: z.uuid().nullish(),
    amount: above0(MOST_AMOUNT),
    unit: word(64),
    /** of a line that is there already; a new one copies the food as it is today */
    kept: FoodSnapshot.nullish(),
  })
  .refine(({ foodId, recipeId }) => !foodId || !recipeId, 'An ingredient is one food or one recipe')
  .refine(({ foodId, recipeId, kept }) => foodId || recipeId || kept, 'An ingredient names a food or brings its copy')
export type IngredientInput = z.infer<typeof IngredientInput>

export const RecipeInput = z.object({
  name: named(LETTERS.recipeName),
  icon: z.enum(FOOD_ICONS).nullish(),
  notes: text(LETTERS.recipeNotes).nullish(),
  servings: above0(MOST_RECIPE_SERVINGS),
  cookedWeightG: above0(MOST_AMOUNT).nullish(),
  split: z.boolean().default(false),
  ingredients: z.array(IngredientInput).min(1).max(MOST_INGREDIENTS),
})
export type RecipeInput = z.infer<typeof RecipeInput>

// What was eaten, to have it again.
export const EatenInput = z.object({
  name: named(LETTERS.recipeName),
  entryIds: z.array(z.uuid()).min(1).max(MOST_INGREDIENTS),
})
export type EatenInput = z.infer<typeof EatenInput>

export const DeletedRecipe = z.object({
  recipe: KeptRecipe.extend({ servings: z.number().positive() }),
  /** the entries that were it, and those that were logged as a part of it */
  entryIds: z.array(z.guid()),
  partIds: z.array(z.guid()),
})
export type DeletedRecipe = z.infer<typeof DeletedRecipe>

export const RecipePlace = z.object({ date: CalendarDay, mealSlot: MealSlot })
export type RecipePlace = z.infer<typeof RecipePlace>

const OneRecipe = z.object({ recipe: Recipe })
const REFUSED_RECIPE = ['invalid_json', 'invalid_input', 'not_found', ...AMOUNT_ERRORS] as const

export const recipes = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/recipes',
    answer: z.object({ items: z.array(ListedRecipe) }),
    errors: [],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/recipes',
    body: RecipeInput,
    answer: OneRecipe,
    status: 201,
    errors: REFUSED_RECIPE,
  }),
  saveEaten: endpoint({
    method: 'POST',
    path: '/api/v1/recipes/eaten',
    body: EatenInput,
    answer: OneRecipe,
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  get: endpoint({
    method: 'GET',
    path: '/api/v1/recipes/[id]',
    params: ById('recipe'),
    answer: OneRecipe,
    errors: ['not_found'],
  }),
  change: endpoint({
    method: 'PUT',
    path: '/api/v1/recipes/[id]',
    params: ById('recipe'),
    body: RecipeInput,
    answer: OneRecipe,
    errors: ['recipe_loop', ...REFUSED_RECIPE],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/recipes/[id]',
    params: ById('recipe'),
    answer: z.object({ ok: z.literal(true), undo: DeletedRecipe }),
    errors: ['not_found'],
  }),
  // Nothing happens when it is there already.
  restore: endpoint({
    method: 'POST',
    path: '/api/v1/recipes/restore',
    body: DeletedRecipe,
    answer: Done,
    errors: ['invalid_json', 'invalid_input', 'recipe_loop'],
  }),
  /** one portion, food by food */
  logFoods: endpoint({
    method: 'POST',
    path: '/api/v1/recipes/[id]/log-foods',
    params: ById('recipe'),
    body: RecipePlace,
    answer: z.object({ entries: z.array(Entry) }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unknown_meal'],
  }),
}
