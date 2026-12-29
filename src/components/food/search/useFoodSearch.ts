import { type Dispatch, type SetStateAction, useState } from 'react'
import type { ApiError } from '@/page/api/ApiError'
import { foodItem, type Item, withoutTwins } from '@/components/food/item/items'
import { type FoodFilters, NO_FILTERS } from './filter/foodFilters'
import { FOOD_LISTS, type FoodList, likelyList } from './filter/foodLists'
import { useFoundFoods } from './useFoundFoods'
import { useMoreFoods } from './online/useMoreFoods'
import { useOpenList } from './filter/useOpenList'
import { useSearchWords } from './useSearchWords'
import { onlineOf } from './onlineOf'
import { rememberWords } from './rememberWords'

interface Options {
  /** text to start with */
  initial?: string
  /** false leaves out recipes */
  own?: boolean
  filters?: Partial<FoodFilters>
}

export interface FoodSearch {
  q: string
  setQ: (text: string) => void
  /** the words the results belong to */
  text: string
  /** there is something to show results for */
  active: boolean
  filters: FoodFilters
  setFilters: Dispatch<SetStateAction<FoodFilters>>
  tab: FoodList
  setTab: (tab: FoodList) => void
  /** the lists there are, and whether each has something; none when there is only one */
  tabs: { tab: FoodList; any: boolean }[]
  items: Item[]
  /** the first answer to a new search is not here yet */
  waiting: boolean
  error: ApiError | null
  retry: () => Promise<void>
  hasMore: boolean
  loadMore: () => Promise<void>
  /** Open Food Facts, while the products are shown */
  online: { busy: boolean; error: ApiError | null; retry: () => void }
  /** keeps the words among the last searches: for when something was chosen */
  remember: () => void
}

// Searching for food, for every screen that does it.
export function useFoodSearch({ initial = '', own = true, filters: first }: Options = {}): FoodSearch {
  const { q, setQ, typed, text, words } = useSearchWords(initial)
  const [filters, setFilters] = useState<FoodFilters>({ ...NO_FILTERS, ...first })
  const found = useFoundFoods({ typed, words, filters, hasDishes: own })
  const { items, phone, online } = found

  const [open, setTab] = useOpenList(typed, likelyList(items, words, online.isAsking))
  const tab = filters.mine ? 'mine' : open
  const { page, isWaiting, error, retry } = phone[tab]
  const { more, loadMore } = useMoreFoods(found.queries[tab])
  const isOneList = filters.mine || filters.category !== null

  const lists = FOOD_LISTS.filter((list) => list !== 'products' || found.hasProducts)
  const hasAny = (list: FoodList): boolean => items[list].length > 0 || (list === 'products' && online.isAsking)

  return {
    q,
    setQ,
    text,
    active: isOneList || words !== '',
    filters,
    setFilters,
    tab,
    setTab,
    tabs: isOneList ? [] : lists.map((list) => ({ tab: list, any: hasAny(list) })),
    items: withoutTwins([...items[tab], ...(more?.items ?? []).map(foodItem).filter(found.isFine)]),
    waiting: isWaiting,
    error,
    retry,
    hasMore: more?.hasMore ?? page?.hasMore ?? false,
    loadMore,
    online: onlineOf(tab, online),
    remember: () => rememberWords(text),
  }
}
