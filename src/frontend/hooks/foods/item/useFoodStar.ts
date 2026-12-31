import { useApp } from '@/frontend/hooks/app/useApp'
import type { UiSwipe } from '@/frontend/utils/ui/uiParts'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import type { FoodFavourites } from './useFoodFavourites'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodStar({ id }: FoodItem, { ids, toggle }: FoodFavourites): UiSwipe {
  const { t } = useApp()
  const isStarred = ids.has(id)
  return {
    icon: isStarred ? 'starFill' : 'star',
    label: t(isStarred ? 'food.unstar' : 'food.star'),
    run: () => toggle(id),
  }
}
