import type { Portion } from '@/domain/food'
import type { Measured } from '@/rules/foods/portionSize'
import { type NutritionBasis, tryToBasis } from './toBasis'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The weight or volume of an amount, or null when nothing states it.
export function equivalentAmount(food: NutritionBasis, portion: Portion): Measured | null {
  const amount = tryToBasis(food, portion)
  if (typeof amount !== 'number') return null
  if (food.basisUnit !== 'serving') return { quantity: amount, unit: food.basisUnit }
  const [one] = (food.servings ?? []).flatMap(({ quantity, unit }) => (unit === 'serving' ? [] : [{ quantity, unit }]))
  return one ? { quantity: amount * one.quantity, unit: one.unit } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function gramsOf(food: NutritionBasis, portion: Portion): number | null {
  const { quantity, unit } = equivalentAmount(food, portion) ?? {}
  if (quantity === undefined || unit === 'g') return quantity ?? null
  return food.density ? quantity * food.density : null
}
