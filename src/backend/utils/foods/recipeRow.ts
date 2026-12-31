import type { NewFoodRow } from '@/backend/database/tables/foods'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { computeRecipe } from '@/shared/calculations/foods/recipeSums'
import { scaleNutrients } from '@/shared/calculations/nutrients/amounts'
import { completeness } from '@/shared/calculations/nutrients/nutrientMap'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import type { Recipe } from '@/shared/schemas/foods/food'
import { searchKey } from '@/shared/utils/text'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface RecipeSaid {
  name: string
  icon?: FoodIcon | null | undefined
  recipe: Recipe
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recipeRow({ name, icon, recipe }: RecipeSaid): Omit<NewFoodRow, 'sourceId'> {
  const { servings, ingredients } = recipe
  const eaten = ingredients.map(({ snapshot: food, amount, unit }) => ({ food, amount, unit }))
  const { total, perServing, flags, weightG } = computeRecipe(eaten, recipe)
  const nutrients = weightG ? scaleNutrients(total, 100 / weightG) : perServing
  const size = weightG
    ? { quantity: weightG / servings, unit: 'g' as const }
    : { quantity: 1, unit: 'serving' as const }
  return {
    name,
    icon: icon ?? foodIcons.of(name),
    recipe,
    searchText: searchKey(name),
    basisUnit: size.unit,
    nutrients,
    nutrientFlags: flags,
    servings: [{ id: 'portion', label: 'portion', ...size }],
    defaultServingId: 'portion',
    completeness: completeness(nutrients),
    source: 'recipe',
    attribution: 'Recipe calculated from its ingredients',
  }
}
