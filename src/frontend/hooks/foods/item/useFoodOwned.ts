import { useSuspenseQueries } from '@tanstack/react-query'
import type { FoodOwn } from '@/frontend/utils/foods/foodItem'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodOwned(): FoodOwn {
  const [starred, foods] = useSuspenseQueries({
    queries: [foodQueries.favourites(), foodQueries.own()],
  })
  return { foods: foods.data.items, starred: starred.data.items }
}
