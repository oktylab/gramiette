import type { FoodAmount } from './entries'

export interface Ingredient extends FoodAmount {
  foodId: string | null
  recipeId: string | null
}

export interface RecipeUse {
  outer: string
  inner: string
}

export type RecipeLink = 'recipeId' | 'partOf'
