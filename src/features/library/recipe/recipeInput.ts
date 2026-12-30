import type { Recipe, RecipeInput } from '@/contracts/recipes'
import { hundredths, tenths } from '@/domain/numbers'

const LEAST = 0.05

const WHOLE_FROM = 10

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function inputOf({ name, icon, servings, cookedWeightG, split, notes, ingredients }: Recipe): RecipeInput {
  return {
    name,
    icon,
    servings,
    cookedWeightG,
    split,
    notes,
    ingredients: ingredients.map(({ foodId, recipeId, amount, unit, snapshot }) => ({
      ...(recipeId ? { recipeId } : { foodId, kept: snapshot }),
      amount,
      unit,
    })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function resizedInput(recipe: Recipe, servings: number): RecipeInput {
  const factor = servings / recipe.servings
  const { ingredients, cookedWeightG, ...rest } = inputOf(recipe)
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
  if (unit === 'g' || unit === 'ml') return scaled < WHOLE_FROM ? tenths(scaled) : Math.round(scaled)
  return Math.max(LEAST, hundredths(scaled))
}
