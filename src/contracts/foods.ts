import { z } from 'zod'
import { LETTERS, MOST_AMOUNT } from '@/config/limits'
import { endpoint } from '@/core/endpoint'
import { Composition, FOOD_SOURCES, FoodScores } from '@/domain/food'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { NutrientFlags } from '@/domain/nutrients'
import { PhotoAddress } from '@/domain/photos'
import { MeasuredUnit } from '@/domain/units'
import { ById, Done, above0, named, pagesOf, text, typed, word } from './fields'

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
  packageUnit: MeasuredUnit.nullable(),
  ingredientsText: z.string().nullable(),
  imageUrl: z.string().nullable(),
  imageLicense: z.string().nullable(),
  scores: FoodScores,
  completeness: z.number(),
  qualityFlags: z.array(z.string()),

  source: z.enum(FOOD_SOURCES),
  sourceId: z.string(),
  sourceUrl: z.string().nullable(),
  sourceUpdatedAt: z.iso.datetime().nullable(),
  language: z.string().nullable(),
  license: z.string(),
  attribution: z.string(),
  importedAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export type Food = z.infer<typeof Food>

export const LoggedFood = z.object({
  ...Food.shape,
  last: z.object({ amount: z.number(), unit: z.string(), mealSlot: z.string() }).nullable(),
})

export type LoggedFood = z.infer<typeof LoggedFood>

const OneFood = z.object({ food: Food })

const Flag = z.enum(['true', 'false']).transform((word) => word === 'true')

const Off = Flag.optional().transform((isOn) => isOn ?? false)

export const FoodQuery = z.object({
  ...pagesOf(500),
  sort: z.enum(['relevance', 'protein']).default('relevance'),
  category: typed(80).optional(),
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

export const FoodPage = z.object({ page: z.number(), items: z.array(LoggedFood), hasMore: z.boolean() })

export type FoodPage = z.infer<typeof FoodPage>

const ServingInput = z.object({
  id: word(40).optional(),
  label: named(80),
  quantity: above0(MOST_AMOUNT),
  unit: MeasuredUnit,
})

export const OwnFoodInput = z.object({
  name: named(LETTERS.foodName),
  brand: typed(LETTERS.brand).nullish(),
  category: typed(120).nullish(),
  barcode: typed(LETTERS.barcode).nullish(),
  basisUnit: MeasuredUnit,
  nutrients: z.record(z.string(), z.number().min(0).max(MOST_AMOUNT)),
  nutrientFlags: NutrientFlags.optional(),
  density: above0(5).nullish(),
  servings: z.array(ServingInput).max(10).default([]),
  packageQuantity: above0(1_000_000).nullish(),
  ingredientsText: text(4000).nullish(),
  imageUrl: PhotoAddress.nullish(),
  icon: z.enum(FOOD_ICONS).nullish(),
  copyOf: z.uuid().nullish(),
})

export type OwnFoodInput = z.infer<typeof OwnFoodInput>

const ByOwnFood = z.object({ id: z.guid('No food of yours with this id') })

const REFUSED_FOOD = ['invalid_json', 'invalid_input', 'energy_required', 'invalid_barcode', 'barcode_exists'] as const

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
    params: ById('food'),
    answer: OneFood,
    errors: ['not_found'],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/foods',
    body: OwnFoodInput,
    answer: OneFood,
    status: 201,
    errors: REFUSED_FOOD,
  }),
  update: endpoint({
    method: 'PUT',
    path: '/api/v1/foods/[id]',
    params: ByOwnFood,
    body: OwnFoodInput,
    answer: OneFood,
    errors: ['not_found', ...REFUSED_FOOD],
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
    params: ById('food'),
    answer: OneFood,
    errors: ['not_found', 'barcode_exists'],
  }),
}
