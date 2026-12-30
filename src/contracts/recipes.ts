import { z } from 'zod'
import { LETTERS, MOST_AMOUNT, MOST_RECIPE_SERVINGS } from '@/config/limits'
import { endpoint } from '@/core/endpoint'
import { CalendarDay } from '@/domain/days'
import { LastUse } from '@/domain/entries'
import { FoodSnapshot } from '@/domain/food'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { AMOUNT_ERRORS } from './amountErrors'
import { Entry } from './diaryEntries'
import { ById, Done, MealSlot, above0, named, text, word } from './fields'
import { Totals } from './nutrition'

const MOST_INGREDIENTS = 60

const Ingredient = z.object({
  foodId: z.guid().nullable(),
  recipeId: z.guid().nullable(),
  amount: z.number(),
  unit: z.string(),
  snapshot: FoodSnapshot,
})

const RecipeNutrition = z.object({
  total: NutrientMap,
  perServing: NutrientMap,
  flags: NutrientFlags,
  missing: Totals.shape.missing,
  rawWeightG: z.number().nullable(),
  weightG: z.number().nullable(),
})

const KeptRecipe = z.object({
  id: z.guid(),
  name: z.string(),
  icon: z.enum(FOOD_ICONS).nullable(),
  notes: z.string().nullable(),
  servings: z.number(),
  cookedWeightG: z.number().nullable(),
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

export const EatenInput = z.object({
  name: named(LETTERS.recipeName),
  entryIds: z.array(z.uuid()).min(1).max(MOST_INGREDIENTS),
})

export type EatenInput = z.infer<typeof EatenInput>

export const DeletedRecipe = z.object({
  recipe: KeptRecipe.extend({ servings: z.number().positive() }),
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
  restore: endpoint({
    method: 'POST',
    path: '/api/v1/recipes/restore',
    body: DeletedRecipe,
    answer: Done,
    errors: ['invalid_json', 'invalid_input', 'recipe_loop'],
  }),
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
