import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import { nutrientsFor, type PortionNutrition } from '@/rules/nutrients/nutrientsFor'

// An amount being typed: null while its field is empty.
export interface Amount {
  amount: number | null
  unit: string
}

// null: no amount, or a unit the food does not have.
export function nutritionOf(basis: NutritionBasis, { amount, unit }: Amount): PortionNutrition | null {
  if (!amount) return null
  try {
    return nutrientsFor(basis, { amount, unit })
  } catch {
    return null
  }
}
