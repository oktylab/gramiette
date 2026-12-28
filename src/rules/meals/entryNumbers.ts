import type { FoodAmount, LightEntry } from '@/domain/entries'
import type { NutrientFlags } from '@/domain/nutrients'
import { nutrientsFor } from '@/rules/nutrients/nutrientsFor'

interface EntryNumbers extends Pick<LightEntry, 'nutrients' | 'equivalentQuantity' | 'equivalentUnit'> {
  nutrientFlags: NutrientFlags
}

// What the diary stores beside an amount, so that no overview has to work it out again.
export function entryNumbers(snapshot: FoodAmount['snapshot'], logged: Omit<FoodAmount, 'snapshot'>): EntryNumbers {
  const { nutrients, flags, equivalent } = nutrientsFor(snapshot, logged)
  const { quantity = null, unit = null } = equivalent ?? {}
  return { nutrients, nutrientFlags: flags, equivalentQuantity: quantity, equivalentUnit: unit }
}
