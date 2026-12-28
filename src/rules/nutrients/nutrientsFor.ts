import type { Portion } from '@/domain/food'
import { mapNutrients, type NutrientFlags, type NutrientMap } from '@/domain/nutrients'
import type { Measured } from '@/rules/foods/portionSize'
import { equivalentAmount } from './equivalentAmount'
import { type NutritionBasis, resolveToBasis } from './toBasis'

export interface PortionNutrition {
  nutrients: NutrientMap
  flags: NutrientFlags
  /** its weight or volume, where something states it */
  equivalent: Measured | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientsFor(food: NutritionBasis, portion: Portion): PortionNutrition {
  const amount = resolveToBasis(food, portion)
  return {
    nutrients: scaleNutrients(food.nutrients, food.basisUnit === 'serving' ? amount : amount / 100),
    flags: { ...food.flags },
    equivalent: equivalentAmount(food, portion),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What is not known stays unknown, and zero stays zero.
export function scaleNutrients(nutrients: NutrientMap, factor: number): NutrientMap {
  return mapNutrients(nutrients, (value) => value * factor)
}
