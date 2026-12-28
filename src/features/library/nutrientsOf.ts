import type { NutrientMap } from '@/domain/nutrients'
import { nutrientsFor } from '@/rules/nutrients/nutrientsFor'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

// Undefined when there is no amount, or the food cannot be measured in that unit.
export function nutrientsOf(basis: NutritionBasis, amount: number | null, unit: string): NutrientMap | undefined {
  if (!amount) return undefined
  try {
    return nutrientsFor(basis, { amount, unit }).nutrients
  } catch {
    return undefined
  }
}
