import type { Portion } from '@/domain/food'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import { portionSize } from './portionSize'

const ALIKE = 0.05

// To a person 181 g and 183 g are the same, and so are "1 can" and 330 ml when the can holds that.
export function sameAmount(basis: NutritionBasis, a: Portion, b: Portion): boolean {
  const [one, other] = [portionSize(basis, a), portionSize(basis, b)]
  if (!one || !other || one.unit !== other.unit) return false
  return Math.abs(one.quantity - other.quantity) <= other.quantity * ALIKE
}
