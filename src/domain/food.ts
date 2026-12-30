import { z } from 'zod'
import { FOOD_ICONS, type FoodIcon } from './foodIcons'
import { NutrientFlags, NutrientMap } from './nutrients'
import { PhotoAddress } from './photos'
import { BasisUnit, MeasuredUnit } from './units'

const TABLES = ['usda', 'ciqual', 'swiss', 'bls', 'norway', 'sweden', 'tfda'] as const

export const FOOD_SOURCES = [...TABLES, 'off', 'csv', 'user'] as const

export type FoodSource = (typeof FOOD_SOURCES)[number]

export const LicenseInfo = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  attribution: z.string(),
  imageLicense: z.string().optional(),
})

export type LicenseInfo = z.infer<typeof LicenseInfo>

export const Serving = z.object({ id: z.string(), label: z.string(), quantity: z.number(), unit: BasisUnit })

export type Serving = z.infer<typeof Serving>

export type OwnServing = Serving & { unit: MeasuredUnit }

export interface Portion {
  amount: number
  unit: string
}

export const Composition = z.object({
  name: z.string(),
  brand: z.string().nullable(),
  basisUnit: BasisUnit,
  nutrients: NutrientMap,
  density: z.number().nullable(),
  servings: z.array(Serving),
  defaultServingId: z.string().nullable(),
})

type Composition = z.infer<typeof Composition>

export const FoodSnapshot = z.object({
  ...Composition.shape,
  flags: NutrientFlags,
  packageQuantity: z.object({ quantity: z.number(), unit: MeasuredUnit }).nullable(),
  foodId: z.guid().nullable(),
  recipeId: z.guid().nullish(),
  source: z.string(),
  sourceId: z.string().nullable(),
  license: z.string().nullable(),
  attribution: z.string().nullable(),
  capturedFrom: z.string().nullable(),
  imageUrl: PhotoAddress.nullish(),
  icon: z.enum(FOOD_ICONS).nullish().catch(undefined),
})

export type FoodSnapshot = z.infer<typeof FoodSnapshot>

export const FoodScores = z.object({
  nutriscore: z.string().optional(),
  nova: z.number().optional(),
  allergens: z.array(z.string()).optional(),
  traces: z.array(z.string()).optional(),
})

export type FoodScores = z.infer<typeof FoodScores>

export interface NormalizedFood extends Composition {
  source: FoodSource
  sourceId: string
  sourceUrl: string | null
  sourceUpdatedAt: Date | null
  license: string
  attribution: string

  names?: Partial<Record<string, string>>
  language: string | null
  synonyms?: string[]
  category: string | null
  icon: FoodIcon

  barcode: string | null
  countries?: string[]
  barcodeAliases: string[]

  nutrientFlags: NutrientFlags
  qualityFlags: string[]
  scores?: FoodScores
  ingredientsText: string | null
  packageQuantity: number | null
  packageUnit: 'g' | 'ml' | null
  imageUrl: string | null
  imageLicense: string | null
}

export const foodKey = (food: Pick<NormalizedFood, 'source' | 'sourceId'>): string => `${food.source}:${food.sourceId}`

export type NutritionBasis = Pick<FoodSnapshot, 'basisUnit' | 'nutrients'> &
  Partial<Pick<FoodSnapshot, 'flags' | 'density' | 'servings' | 'defaultServingId' | 'packageQuantity'>>
