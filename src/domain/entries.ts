import { z } from 'zod'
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

export const DRINKS_SLOT = 'drinks'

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

export const LastUse = z.object({ amount: z.number(), unit: z.string(), mealSlot: z.string(), at: z.iso.datetime() })

export type LastUse = z.infer<typeof LastUse>

export interface FoodAmount {
  snapshot: FoodSnapshot
  amount: number
  unit: string
}
