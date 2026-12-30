import { useLastAmounts } from '@/components/food/log/useLastAmounts'
import type { Portion } from '@/domain/food'
import { useApp } from '@/page/app/useApp'
import type { Item } from './item'
import { itemFacts, type ItemFacts } from './itemFacts'
import { type Favourites, useFavourites } from './useFavourites'
import { useOwnPortions } from './useOwnPortions'

export interface Items {
  facts: (item: Item) => ItemFacts
  favourites: Favourites
  last: Map<string, Portion>
}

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
