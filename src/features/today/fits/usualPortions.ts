import { isForPrepared, sheetFoodFromFood } from '@/components/food'
import type { OwnPortions } from '@/components/food/item/OwnPortions'
import type { LoggedFood } from '@/contracts/foods'
import { nutrientsFor } from '@/rules/nutrients/nutrientsFor'
import type { Portion } from './whatFits'

export interface UsualPortion extends Portion {
  food: LoggedFood
}

// What was logged last, with its numbers. Left out: a food that lost the unit it was logged in, and one
// with values for the prepared product, which only its sheet asks about.
export function usualPortions(foods: readonly LoggedFood[], own: OwnPortions): UsualPortion[] {
  return foods.flatMap((food) => {
    if (!food.last || isForPrepared(food)) return []
    const { amount, unit } = food.last
    try {
      const basis = own.join(food.id, sheetFoodFromFood(food).basis)
      const { energy, protein } = nutrientsFor(basis, { amount, unit }).nutrients
      return [{ name: food.name, energy, protein, food }]
    } catch {
      return []
    }
  })
}
