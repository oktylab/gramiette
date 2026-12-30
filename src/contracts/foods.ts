import { z } from 'zod'
import { MOST_AMOUNT } from '@/config/amounts'
import { LETTERS } from '@/config/letters'
import { endpoint } from '@/core/endpoint'
import { FOOD_SOURCES } from '@/domain/food'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { ById, Done } from './common'
import { Composition } from './foodSnapshot'
import { NutrientFlags } from './nutrition'
import { PhotoAddress } from './photos'
import { above0, MeasuredUnit, named, pagesOf, text, typed, word } from './typed'

const Scores = z.object({
  /** a to e */
  nutriscore: z.string().optional(),
  /** 1 is not processed, 4 is the most */
  nova: z.number().optional(),
  allergens: z.array(z.string()).optional(),
  traces: z.array(z.string()).optional(),
})

export const Food = z.object({
  id: z.guid(),
  /** who made it; null in the catalogue */
  createdBy: z.guid().nullable(),
  archivedAt: z.iso.datetime().nullable(),

  ...Composition.shape,
  /** by language */
  names: z.partialRecord(z.string(), z.string()),
  category: z.string().nullable(),
  /** what it is drawn as where it has no picture */
  icon: z.enum(FOOD_ICONS),
  barcode: z.string().nullable(),
  /** where a product is sold, ISO codes */
  countries: z.array(z.string()),
  nutrientFlags: NutrientFlags,
  packageQuantity: z.number().nullable(),
  packageUnit: MeasuredUnit.nullable(),
  ingredientsText: z.string().nullable(),
  imageUrl: z.string().nullable(),
  imageLicense: z.string().nullable(),
  scores: Scores,
  /** how much of the record is filled in, 0 to 1 */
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
  /** the amount and the meal of the last time */
  last: z.object({ amount: z.number(), unit: z.string(), mealSlot: z.string() }).nullable(),
})
export type LoggedFood = z.infer<typeof LoggedFood>

const OneFood = z.object({ food: Food })

// In an address everything is a word.
const Flag = z.enum(['true', 'false']).transform((word) => word === 'true')
const Off = Flag.optional().transform((isOn) => isOn ?? false)

export const FoodQuery = z.object({
  ...pagesOf(500),
  /** by the words, or by how much protein there is for the energy */
  sort: z.enum(['relevance', 'protein']).default('relevance'),
  category: typed(80).optional(),
  /** their ids with commas between; one that is not known says nothing */
  source: z
    .string()
    .optional()
    .transform((ids) => (ids ? FOOD_SOURCES.filter((source) => ids.split(',').includes(source)) : undefined)),
  hasBarcode: Flag.optional(),
  complete: Off,
  mine: Off,
  /** what the person deleted, the latest first */
  archived: Off,
  /** 1: these words belong to the last searches */
  remember: z
    .string()
    .optional()
    .transform((word) => word === '1'),
})
export type FoodQuery = z.infer<typeof FoodQuery>

export const FoodPage = z.object({ page: z.number(), items: z.array(LoggedFood), hasMore: z.boolean() })
export type FoodPage = z.infer<typeof FoodPage>

const ServingInput = z.object({
  /** kept from the food it had before, because what was logged in it says so */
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
  /** in 100 g or 100 ml. What the label does not say is not there */
  nutrients: z.record(z.string(), z.number().min(0).max(MOST_AMOUNT)),
  nutrientFlags: NutrientFlags.optional(),
  density: above0(5).nullish(),
  servings: z.array(ServingInput).max(10).default([]),
  packageQuantity: above0(1_000_000).nullish(),
  ingredientsText: text(4000).nullish(),
  /** without one, the food has no picture any more */
  imageUrl: PhotoAddress.nullish(),
  /** without one its name says which */
  icon: z.enum(FOOD_ICONS).nullish(),
  /** a food of the catalogue that it corrects, and with which it may share the barcode */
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
  /** all that the person made, the one changed last first */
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
