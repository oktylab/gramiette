import type { Recipe, RecipeInput } from '@/contracts/recipes'
import { scaleAmount } from '@/features/library/scaleAmount'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whether it can be saved again as it is: an ingredient whose food is gone cannot.
export function canRestore({ ingredients }: Recipe): boolean {
  return ingredients.every(({ foodId, ingredientRecipeId }) => foodId || ingredientRecipeId)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function inputOf({ name, servings, cookedWeightG, notes, ingredients }: Recipe): RecipeInput {
  return {
    name,
    servings,
    cookedWeightG,
    notes,
    ingredients: ingredients.map(({ foodId, ingredientRecipeId, amount, unit, snapshot }) => ({
      ...(ingredientRecipeId ? { ingredientRecipeId } : { foodId, kept: snapshot }),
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
