import type { MeasuredUnit } from '@/shared/enums/units'
import type { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  equivalentUnit: MeasuredUnit | null
}
