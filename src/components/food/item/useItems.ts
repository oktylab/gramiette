import type { Portion } from '@/domain/food'
import { useApp } from '@/page/app/useApp'
import { type ItemFacts, itemFacts } from './itemFacts'
import type { Item } from './items'
import { type Favourites, useFavourites } from './useFavourites'
import { useLastAmounts } from '@/components/food/log/useLastAmounts'
import { useOwnPortions } from './useOwnPortions'

export interface Items {
  /** how the row of an item reads */
  facts: (item: Item) => ItemFacts
  favourites: Favourites
  last: Map<string, Portion>
}

// What every list of foods needs besides the foods.
export function useItems(): Items {
  const { t, fmt, user } = useApp()
  const last = useLastAmounts()
  const favourites = useFavourites()
  const own = useOwnPortions()
  const reader = { t, num: fmt.num, locale: user.locale, imperial: user.unitSystem === 'imperial', own }
  const facts = (item: Item): ItemFacts =>
    itemFacts(item, { ...reader, last: item.kind === 'food' ? (item.food.last ?? last.get(item.food.id)) : null })
  return { facts, favourites, last }
}
