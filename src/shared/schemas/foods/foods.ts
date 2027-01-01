import { z } from 'zod'
import { LETTERS, MOST_AMOUNT, MOST_OWN_SERVINGS } from '@/shared/config/foods/limits'
import { endpoint } from '@/shared/core/endpoint'
import { FOOD_MARKS, FOOD_SOURCES } from '@/shared/enums/foodSources'
import { MEASURED_UNITS } from '@/shared/enums/units'
import { Composition, FoodScores, PhotoAddress, Recipe } from '@/shared/schemas/foods/food'
import { FOOD_ICONS } from '@/shared/enums/foodIcons'
import { NutrientFlags } from '@/shared/schemas/nutrients/nutrientMap'
import { Done } from '@/shared/schemas/profile/fields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const Food = z.object({
  id: z.guid(),
  createdBy: z.guid().nullable(),
  archivedAt: z.iso.datetime().nullable(),

  ...Composition.shape,
  names: z.partialRecord(z.string(), z.string()),
  category: z.string().nullable(),
  icon: z.enum(FOOD_ICONS),
  barcode: z.string().nullable(),
  countries: z.array(z.string()),
  nutrientFlags: NutrientFlags,
  packageQuantity: z.number().nullable(),
  packageUnit: z.enum(MEASURED_UNITS).nullable(),
  recipe: Recipe.nullable(),
  ingredientsText: z.string().nullable(),
  imageUrl: z.string().nullable(),
  imageLicense: z.string().nullable(),
  scores: FoodScores,
  completeness: z.number(),
  qualityFlags: z.array(z.enum(FOOD_MARKS)),

  source: z.enum(FOOD_SOURCES),
  sourceId: z.string(),
  sourceUrl: z.string().nullable(),
  sourceUpdatedAt: z.iso.datetime().nullable(),
  language: z.string().nullable(),
  license: z.string().nullable(),
  attribution: z.string(),
  importedAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export type Food = z.infer<typeof Food>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const RecipeFood = z.object({ ...Food.shape, recipe: Recipe })

export type RecipeFood = z.infer<typeof RecipeFood>

export const LastUse = z.object({ amount: z.number(), unit: z.string(), mealSlot: z.string(), at: z.iso.datetime() })

export type LastUse = z.infer<typeof LastUse>

export const LoggedFood = z.object({ ...Food.shape, last: LastUse.omit({ at: true }).nullable() })

export type LoggedFood = z.infer<typeof LoggedFood>

const Flag = z.enum(['true', 'false']).transform((word) => word === 'true')

const Off = Flag.optional().transform((isOn) => isOn ?? false)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FoodQuery = z.object({
  q: z.string().trim().max(120).default(''),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  sort: z.enum(['relevance', 'protein']).default('relevance'),
  category: z.string().trim().max(80).optional(),
  source: z
    .string()
    .optional()
    .transform((ids) => (ids ? FOOD_SOURCES.filter((source) => ids.split(',').includes(source)) : undefined)),
  hasBarcode: Flag.optional(),
  complete: Off,
  mine: Off,
  archived: Off,
  remember: z
    .string()
    .optional()
    .transform((word) => word === '1'),
})

export type FoodQuery = z.infer<typeof FoodQuery>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FoodPage = z.object({ page: z.number(), items: z.array(LoggedFood), hasMore: z.boolean() })

export type FoodPage = z.infer<typeof FoodPage>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ServingInput = z.object({
  id: z.string().max(40).min(1).optional(),
  label: z.string().trim().max(80).min(1),
  quantity: z.number().positive().max(MOST_AMOUNT),
  unit: z.enum(MEASURED_UNITS),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const OwnFoodInput = z.object({
  name: z.string().trim().max(LETTERS.foodName).min(1),
  brand: z.string().trim().max(LETTERS.brand).nullish(),
  category: z.string().trim().max(120).nullish(),
  barcode: z.string().trim().max(LETTERS.barcode).nullish(),
  basisUnit: z.enum(MEASURED_UNITS),
  nutrients: z.record(z.string(), z.number().min(0).max(MOST_AMOUNT)),
  nutrientFlags: NutrientFlags.optional(),
  density: z.number().positive().max(5).nullish(),
  servings: z.array(ServingInput).max(MOST_OWN_SERVINGS).default([]),
  packageQuantity: z.number().positive().max(1_000_000).nullish(),
  ingredientsText: z.string().max(LETTERS.ingredients).nullish(),
  imageUrl: PhotoAddress.nullish(),
  icon: z.enum(FOOD_ICONS).nullish(),
  copyOf: z.uuid().nullish(),
})

export type OwnFoodInput = z.infer<typeof OwnFoodInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ByOwnFood = z.object({ id: z.guid('No food of yours with this id') })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const foods = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/foods',
    query: FoodQuery,
    answer: FoodPage,
    errors: ['invalid_input'],
  }),
  own: endpoint({
    method: 'GET',
    path: '/api/v1/foods/own',
    answer: z.object({ items: z.array(LoggedFood) }),
    errors: [],
  }),
  categories: endpoint({
    method: 'GET',
    path: '/api/v1/foods/categories',
    answer: z.object({ items: z.array(z.object({ name: z.string(), count: z.number() })) }),
    errors: [],
  }),
  get: endpoint({
    method: 'GET',
    path: '/api/v1/foods/[id]',
    params: z.object({ id: z.guid('food not found') }),
    answer: z.object({ item: Food }),
    errors: ['not_found'],
  }),
  add: endpoint({
    method: 'POST',
    path: '/api/v1/foods',
    body: OwnFoodInput,
    answer: z.object({ item: Food }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'energy_required', 'invalid_barcode', 'barcode_exists'],
  }),
  save: endpoint({
    method: 'PUT',
    path: '/api/v1/foods/[id]',
    params: ByOwnFood,
    body: OwnFoodInput,
    answer: z.object({ item: Food }),
    errors: ['not_found', 'invalid_json', 'invalid_input', 'energy_required', 'invalid_barcode', 'barcode_exists'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/foods/[id]',
    params: ByOwnFood,
    answer: Done,
    errors: ['not_found'],
  }),
  restore: endpoint({
    method: 'POST',
    path: '/api/v1/foods/[id]/restore',
    params: z.object({ id: z.guid('food not found') }),
    answer: z.object({ item: Food }),
    errors: ['not_found', 'barcode_exists'],
  }),
}
