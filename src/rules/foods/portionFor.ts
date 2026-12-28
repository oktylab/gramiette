import type { Portion } from '@/domain/food'
import { type NutritionBasis, tryToBasis } from '@/rules/nutrients/toBasis'
import { defaultAmount } from './defaultAmount'

// What a food is logged with when nobody is asked: as last time where that still fits the food, else as a new one.
export function portionFor(food: NutritionBasis, last: Portion | null | undefined, imperial: boolean): Portion {
  if (!last) return defaultAmount(food, imperial)
  const { amount, unit } = last
  // one's own portion may not have loaded here yet; the engine knows it
  const isOwn = amount > 0 && unit.startsWith('serving:u-')
  return isOwn || typeof tryToBasis(food, last) === 'number' ? { amount, unit } : defaultAmount(food, imperial)
}
