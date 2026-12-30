import type { FoodIcon } from './foodIcons'
import type { NutrientFlags, NutrientMap } from './nutrients'
import type { BasisUnit, MEASURED_UNITS } from './units'

// The national tables, then packaged products, foods read from a file, and the person's own.
const TABLES = ['usda', 'ciqual', 'swiss', 'bls', 'norway', 'sweden', 'tfda'] as const
export const FOOD_SOURCES = [...TABLES, 'off', 'csv', 'user'] as const
export type FoodSource = (typeof FOOD_SOURCES)[number]

export interface LicenseInfo {
  /** the SPDX identifier, where there is one */
  id: string
  name: string
  url: string
  attribution: string
  /** of the pictures, when they have another one */
  imageLicense?: string
}

// What the pack or the table calls one: "1 slice", 30 g.
export interface Serving {
  id: string
  label: string
  quantity: number
  unit: BasisUnit
}

// One the person made for a food.
export interface OwnServing {
  id: string
  label: string
  quantity: number
  unit: (typeof MEASURED_UNITS)[number]
}

export interface Portion {
  amount: number
  /** a unit of weight or volume, `serving`, `serving:<id>` or `package` */
  unit: string
}

// What a food is, for everything that is worked out from it. Every number is for 100 g, 100 ml or one serving.
interface Composition {
  name: string
  brand: string | null
  basisUnit: BasisUnit
  nutrients: NutrientMap
  /** g in a ml */
  density: number | null
  servings: Serving[]
  defaultServingId: string | null
}

// The copy a day, a meal or a recipe keeps, so that a change in the catalogue changes nothing that was eaten. It is
// stored, and in backups: a key here never changes its name.
export interface FoodSnapshot extends Composition {
  foodId: string | null
  recipeId?: string | null
  source: string
  sourceId: string | null
  flags: NutrientFlags
  packageQuantity: { quantity: number; unit: 'g' | 'ml' } | null
  license: string | null
  attribution: string | null
  /** when the catalogue had last changed the food */
  capturedFrom: string | null
  /** the photo of a quick entry. That of a food is not copied, because it may be replaced */
  imageUrl?: string | null
  /** what it was drawn as; a copy of an early version does not say it */
  icon?: FoodIcon | null
}

export interface FoodScores {
  /** a to e */
  nutriscore?: string
  /** 1 to 4, how processed it is */
  nova?: number
  allergens?: string[]
  traces?: string[]
}

// What every source of foods is turned into. The rest of the app never sees a source's own shape.
export interface NormalizedFood extends Composition {
  source: FoodSource
  sourceId: string
  sourceUrl: string | null
  sourceUpdatedAt: Date | null
  license: string
  attribution: string

  /** by language: { fr: 'Lait' } */
  names?: Partial<Record<string, string>>
  language: string | null
  synonyms?: string[]
  category: string | null
  /** what it is drawn as where it has no picture */
  icon: FoodIcon

  barcode: string | null
  /** where it is sold, ISO codes; nothing for what is no product */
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

// One food of one source, wherever it is stored.
export const foodKey = (food: Pick<NormalizedFood, 'source' | 'sourceId'>): string => `${food.source}:${food.sourceId}`
