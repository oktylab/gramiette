import type { FoodAmount } from './entries'

// One food of a recipe, with the copy its numbers come from.
export interface Ingredient extends FoodAmount {
  // a food, a recipe, or neither: something that is in no list
  foodId: string | null
  recipeId: string | null
}

// One recipe is an ingredient of another.
export interface RecipeUse {
  outer: string
  inner: string
}

// How an entry names a recipe: it was that recipe, or was logged as a part of it.
export type RecipeLink = 'recipeId' | 'partOf'
