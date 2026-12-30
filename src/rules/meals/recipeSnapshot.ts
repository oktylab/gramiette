import type { FoodAmount } from '@/domain/entries'
import type { FoodSnapshot } from '@/domain/food'
import type { FoodIcon } from '@/domain/foodIcons'
import { snapshotOf } from '@/rules/foods/snapshot'
import { recipeBasis } from './computeRecipe'
import { recipeNutrition } from './recipeNutrition'

interface Recipe {
  id: string
  name: string
  servings: number
  cookedWeightG: number | null
  updatedAt: Date
  icon?: FoodIcon | null
}

export function recipeSnapshot(recipe: Recipe, ingredients: FoodAmount[]): FoodSnapshot {
  const { id, name, servings, updatedAt, icon } = recipe
  return snapshotOf({
    ...recipeBasis(recipeNutrition(recipe, ingredients), servings),
    name,
    source: 'recipe',
    sourceId: id,
    recipeId: id,
    attribution: 'Recipe calculated from its ingredients',
    capturedFrom: updatedAt.toISOString(),
    ...(icon && { icon }),
  })
}
