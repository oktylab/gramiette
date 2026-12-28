import type { FoodAmount } from '@/domain/entries'
import type { FoodSnapshot, Portion } from '@/domain/food'
import { equivalentAmount } from '@/rules/nutrients/equivalentAmount'
import { tryToBasis } from '@/rules/nutrients/toBasis'

// The same amount of the changed recipe: in portions when it has no weight any more to take grams of.
export function refit({ snapshot, amount, unit }: FoodAmount, next: FoodSnapshot): Portion {
  const found = tryToBasis(next, { amount, unit })
  if (typeof found === 'number') return { amount, unit }
  const eaten = equivalentAmount(snapshot, { amount, unit })
  const portion = equivalentAmount(snapshot, { amount: 1, unit: 'serving' })
  if (!eaten || !portion) throw found
  return { amount: eaten.quantity / portion.quantity, unit: 'serving' }
}
