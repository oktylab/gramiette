import { type Dispatch, type SetStateAction, useState } from 'react'
import { FOOD_SEARCH } from '@/frontend/config/foods/foodSearch'
import { type FoodFilters, type FoodList, type FoodListQuery, likelyList } from '@/frontend/utils/foods/foodFilters'
import { type FoodItem, withoutTwins } from '@/frontend/utils/foods/foodItem'
import { useFoodFound } from './useFoodFound'
import { useFoodWords } from './useFoodWords'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodSearch {
  q: string
  setQ: (text: string) => void
  text: string
  isActive: boolean
  filters: FoodFilters
  setFilters: Dispatch<SetStateAction<FoodFilters>>
  tab: FoodList
  setTab: (tab: FoodList) => void
  tabs: { tab: FoodList; hasAny: boolean }[]
  items: FoodItem[]
  query: FoodListQuery | null
  hasMore: boolean
  loadMore: () => void
  online: { isBusy: boolean; error: unknown; retry: () => void }
  remember: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodSearch(initial = ''): FoodSearch {
  const { q, setQ, typed, text, words, remember } = useFoodWords(initial)
  const [filters, setFilters] = useState<FoodFilters>(FOOD_SEARCH.noFilters)
  const found = useFoodFound({ typed, words, filters })
  const { items, phone, online } = found
  const [picked, setPicked] = useState<FoodList | null>(null)
  if (picked && !typed) setPicked(null)
  const tab = filters.mine ? 'mine' : (picked ?? likelyList(items, words, online.isAsking))
  const query = found.queries[tab]
  const { more, hasMore, loadMore } = phone[tab]
  const isOneList = filters.mine || filters.category !== null
  const lists = FOOD_SEARCH.lists.filter((list) => list !== 'products' || found.hasProducts)
  const hasAny = (list: FoodList): boolean => items[list].length > 0 || (list === 'products' && online.isAsking)
  const isOnline = tab === 'products'
  return {
    ...{ q, setQ, text, remember, filters, setFilters, tab, query },
    isActive: isOneList || words !== '',
    setTab: setPicked,
    tabs: isOneList ? [] : lists.map((list) => ({ tab: list, hasAny: hasAny(list) })),
    items: withoutTwins([...items[tab], ...more.filter(found.isFine)]),
    hasMore,
    loadMore,
    online: { isBusy: isOnline && online.isAsking, error: isOnline ? online.error : null, retry: online.retry },
  }
}
