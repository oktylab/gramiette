import type { RecipeFood } from '@/shared/schemas/foods/foods'
import type { RecipeInput } from '@/shared/schemas/foods/recipes'
import { hundredths, tenths } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function inputOf({ name, icon, recipe }: RecipeFood): RecipeInput {
  return {
    name,
    icon,
    ...recipe,
    ingredients: recipe.ingredients.map(({ snapshot: kept, ...line }) => ({ ...line, kept })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function resizedInput(food: RecipeFood, servings: number): RecipeInput {
  const factor = servings / food.recipe.servings
  const { ingredients, cookedWeightG, ...rest } = inputOf(food)
  return {
    ...rest,
    servings,
    cookedWeightG: cookedWeightG && Math.round(cookedWeightG * factor),
    ingredients: ingredients.map((item) => ({ ...item, amount: scaleAmount(item.amount, item.unit, factor) })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function scaleAmount(amount: number, unit: string, factor: number): number {
  const scaled = amount * factor
  if (unit === 'g' || unit === 'ml') return scaled < 10 ? tenths(scaled) : Math.round(scaled)
  return Math.max(0.05, hundredths(scaled))
}
