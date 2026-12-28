import type { FoodAmount } from '@/domain/entries'
import { equivalentAmount } from '@/rules/nutrients/equivalentAmount'

// How much of the whole recipe was eaten: by weight when the recipe has one, else by portions.
export function recipeShare(eaten: FoodAmount, recipe: { servings: number; weightG: number | null }): number {
  const { snapshot } = eaten
  const amount = equivalentAmount(snapshot, eaten)
  if (amount && recipe.weightG) return amount.quantity / recipe.weightG
  const portion = equivalentAmount(snapshot, { amount: 1, unit: 'serving' })
  // logged without a weight, the portion was the only unit
  const portions = amount && portion ? amount.quantity / portion.quantity : eaten.amount
  return portions / recipe.servings
}
