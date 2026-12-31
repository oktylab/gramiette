import { useState } from 'react'
import type { Portion } from '@/shared/schemas/foods/food'
import type { RecipeFood } from '@/shared/schemas/foods/foods'
import type { FoodEntrySource } from '@/frontend/utils/foods/foodEntry'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { isRecipe } from '@/shared/calculations/foods/recipeSums'
import { type FoodSheetFood, withLast } from '@/frontend/utils/foods/foodSheetFood'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddOpened {
  food: FoodSheetFood | null
  split: RecipeFood | null
  foundBy?: FoodEntrySource
  open: (item: FoodItem, foundBy: FoodEntrySource) => void
  close: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useAddOpened(last: ReadonlyMap<string, Portion>): AddOpened {
  const [opened, setOpened] = useState<{ item: FoodItem; foundBy: FoodEntrySource } | null>(null)
  const acts = {
    open: (item: FoodItem, foundBy: FoodEntrySource) => setOpened({ item, foundBy }),
    close: () => setOpened(null),
  }
  if (!opened) return { food: null, split: null, ...acts }
  const { item, foundBy } = opened
  if (isRecipe(item) && item.recipe.split) return { food: null, split: item, foundBy, ...acts }
  return { food: withLast(item, last), split: null, foundBy, ...acts }
}
