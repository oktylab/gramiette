import type { FoodSnapshot } from './food'
import type { NutrientFlags, NutrientMap } from './nutrients'

export const ENTRY_SOURCES = [
  'search',
  'barcode',
  'recent',
  'favourite',
  'custom',
  'recipe',
  'ai_photo',
  'copy',
  'saved_meal',
  'drink',
  'import',
] as const

// What the overviews of many days add up: an entry without its snapshot.
export interface LightEntry {
  date: string
  foodId: string | null
  name: string
  mealSlot: string
  nutrients: NutrientMap
  flags: NutrientFlags
  estimated: boolean
  amount: number
  unit: string
  equivalentQuantity: number | null
  equivalentUnit: 'g' | 'ml' | null
}

export interface LastUse {
  amount: number
  unit: string
  mealSlot: string
  /** when it was logged, not the day it was logged for */
  at: string
}

// An amount of what the snapshot describes.
export interface FoodAmount {
  snapshot: FoodSnapshot
  amount: number
  unit: string
}

export interface SavedMealItem extends FoodAmount {
  foodId: string | null
  recipeId: string | null
  name: string
}
