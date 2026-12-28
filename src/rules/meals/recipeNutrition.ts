import type { FoodAmount } from '@/domain/entries'
import { computeRecipe, type RecipeSums } from './computeRecipe'

export function recipeNutrition(
  recipe: { servings: number; cookedWeightG: number | null },
  ingredients: FoodAmount[],
): RecipeSums {
  return computeRecipe(
    ingredients.map(({ snapshot: food, amount, unit }) => ({ food, amount, unit })),
    recipe,
  )
}
