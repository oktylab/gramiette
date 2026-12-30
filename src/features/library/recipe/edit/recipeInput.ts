import type { Recipe, RecipeInput } from '@/contracts/recipes'
import { scaleAmount } from '@/features/library/scaleAmount'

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
// The same dish for another number of portions, every amount with it.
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
