import type { Portion } from '@/shared/schemas/foods/food'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodLastAmounts } from '@/frontend/hooks/foods/amount/useFoodLastAmounts'
import { useFoodOwnPortions } from '@/frontend/hooks/foods/amount/useFoodOwnPortions'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { type FoodItemFacts, foodItemFacts } from '@/frontend/utils/foods/foodItemFacts'
import { type FoodFavourites, useFoodFavourites } from './useFoodFavourites'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodItems {
  facts: (item: FoodItem) => FoodItemFacts
  favourites: FoodFavourites
  last: Map<string, Portion>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodItems(): FoodItems {
  const { t, fmt, user } = useApp()
  const last = useFoodLastAmounts()
  const favourites = useFoodFavourites()
  const own = useFoodOwnPortions()
  const reader = { t, num: fmt.num, locale: user.locale, imperial: user.unitSystem === 'imperial', own }
  const facts = (food: FoodItem): FoodItemFacts =>
    foodItemFacts(food, { ...reader, last: food.last ?? last.get(food.id) ?? null })
  return { facts, favourites, last }
}
