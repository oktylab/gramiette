import { useApp } from '@/page/app/useApp'
import type { SwipeAction } from './FoodRow'
import type { Item } from '@/components/food/item/items'
import type { Items } from '@/components/food/item/useItems'

// Only a food can be a favourite.
export function useStar(item: Item, { favourites }: Items): SwipeAction | undefined {
  const { t } = useApp()
  if (item.kind !== 'food') return undefined
  const { id } = item.food
  const run = (): void => favourites.toggle(id)
  return favourites.ids.has(id)
    ? { icon: 'starFill', label: t('food.unstar'), run }
    : { icon: 'star', label: t('food.star'), run }
}
