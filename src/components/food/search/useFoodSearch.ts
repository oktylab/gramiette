import { type Dispatch, type SetStateAction, useEffect, useMemo, useState } from 'react'
import { foodItem, type Item, withNews, withoutTwins } from '@/components/food/item/item'
import { sourcesOn, tablesOn } from '@/config/foodSources'
import { type Food, type FoodPage, foods, type LoggedFood } from '@/contracts/foods'
import { products } from '@/contracts/products'
import { recipes } from '@/contracts/recipes'
import { pathTo } from '@/core/endpoint'
import { matches } from '@/domain/text'
import type { ApiError } from '@/page/api/ApiError'
import { ask } from '@/page/api/request'
import { useLater } from '@/page/api/useLater'
import { useApp } from '@/page/app/useApp'
import { useDebounced } from '@/page/app/useDebounced'
import {
  FEWEST_LETTERS_HERE,
  FOOD_LISTS,
  type FoodFilters,
  type FoodList,
  type FoodListQuery,
  isSameSearch,
  likelyList,
  listQueries,
  NO_FILTERS,
  onlineOf,
  passes,
  rememberWords,
} from './foodFilters'

const STOPPED_MS = 600

const FEWEST_LETTERS_ONLINE = 3

const TYPING_MS = 180

interface More {
  search: string
  page: number
  items: LoggedFood[]
  hasMore: boolean
  isLoading: boolean
}

export interface Search {
  words: string
  retries: number
}

interface Answer {
  to: Search
  items: Food[]
  error: ApiError | null
  isLoading: boolean
}

export interface OnlineFoods {
  items: Food[]
  isAsking: boolean
  error: ApiError | null
  retry: () => void
}

interface Options {
  initial?: string
  own?: boolean
  filters?: Partial<FoodFilters>
}

export interface FoodSearch {
  q: string
  setQ: (text: string) => void
  text: string
  active: boolean
  filters: FoodFilters
  setFilters: Dispatch<SetStateAction<FoodFilters>>
  tab: FoodList
  setTab: (tab: FoodList) => void
  tabs: { tab: FoodList; any: boolean }[]
  items: Item[]
  query: FoodListQuery | null
  hasMore: boolean
  loadMore: () => Promise<void>
  online: { busy: boolean; error: ApiError | null; retry: () => void }
  remember: () => void
}

interface Asked {
  typed: string
  words: string
  filters: FoodFilters
  hasDishes: boolean
}

interface FoundFoods {
  items: Record<FoodList, Item[]>
  queries: Record<FoodList, FoodListQuery | null>
  phone: Record<FoodList, FoodPage | undefined>
  online: OnlineFoods
  hasProducts: boolean
  isFine: (item: Item) => boolean
}

interface SearchWords {
  q: string
  setQ: (text: string) => void
  typed: string
  text: string
  words: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useOpenList(typed: string, likely: FoodList): [open: FoodList, pick: (list: FoodList) => void] {
  const [picked, setPicked] = useState<FoodList | null>(null)
  if (picked && !typed) setPicked(null)
  return [picked ?? likely, setPicked]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useMoreFoods(query: FoodListQuery | null): { more: More | null; loadMore: () => Promise<void> } {
  const search = query && pathTo(foods.list, { query })
  const [loaded, setLoaded] = useState<More | null>(null)
  const more = loaded?.search === search ? loaded : null

  async function loadMore(): Promise<void> {
    if (!query || !search || more?.isLoading) return
    const before = more ?? { search, page: 1, items: [], hasMore: true, isLoading: false }
    setLoaded({ ...before, isLoading: true })
    const page = before.page + 1
    const next = await ask(foods.list, { query: { ...query, page } }).catch(() => null)
    const after = next
      ? { ...before, page, items: [...before.items, ...next.items], hasMore: next.hasMore }
      : { ...before, isLoading: false }
    setLoaded((now) => (now?.search === search ? after : now))
  }

  return { more, loadMore }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useOnlineFoods(typed: string, isAllowed: boolean): OnlineFoods {
  const settled = useDebounced(typed, STOPPED_MS)
  const isWanted = isAllowed && typed.length >= FEWEST_LETTERS_ONLINE
  const words = isWanted && settled === typed ? typed : null
  const [retried, setRetried] = useState<Search | null>(null)
  const retries = retried && retried.words === words ? retried.retries : 0
  const [latest, setLatest] = useState<Answer | null>(null)

  useEffect(() => {
    if (!words) return
    const to = { words, retries }
    let isCurrent = true
    const finish = (found: Partial<Answer>): void =>
      setLatest((now) => (now && isSameSearch(now.to, to) ? { ...now, ...found, isLoading: false } : now))
    queueMicrotask(() => isCurrent && setLatest({ to, items: [], error: null, isLoading: true }))
    ask(products.list, { body: { q: words, again: retries > 0 } }).then(
      ({ items }) => finish({ items }),
      (error: ApiError) => finish(error.code === 'superseded' ? {} : { error }),
    )
    return () => {
      isCurrent = false
    }
  }, [words, retries])

  const answer = words && latest && isSameSearch(latest.to, { words, retries }) ? latest : null
  return {
    items: answer?.items ?? [],
    isAsking: isWanted && (!answer || answer.isLoading),
    error: answer?.error ?? null,
    retry: () => words && setRetried({ words, retries: retries + 1 }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodSearch({ initial = '', own = true, filters: first }: Options = {}): FoodSearch {
  const { q, setQ, typed, text, words } = useSearchWords(initial)
  const [filters, setFilters] = useState<FoodFilters>({ ...NO_FILTERS, ...first })
  const found = useFoundFoods({ typed, words, filters, hasDishes: own })
  const { items, phone, online } = found

  const [open, setTab] = useOpenList(typed, likelyList(items, words, online.isAsking))
  const tab = filters.mine ? 'mine' : open
  const query = found.queries[tab]
  const { more, loadMore } = useMoreFoods(query)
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
    query,
    hasMore: more?.hasMore ?? phone[tab]?.hasMore ?? false,
    loadMore,
    online: onlineOf(tab, online),
    remember: () => rememberWords(text),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useFoundFoods({ typed, words, filters, hasDishes }: Asked): FoundFoods {
  const { foodSources, allergens } = useApp().user.settings
  const tables = [...tablesOn(foodSources), 'csv'].join(',')
  const queries = listQueries({ words, filters, tables })
  const phone = {
    foods: usePhoneFoods(queries.foods),
    products: usePhoneFoods(queries.products),
    mine: usePhoneFoods(queries.mine),
  }
  const canAsk = sourcesOn(foodSources).includes('off')
  const online = useOnlineFoods(typed, canAsk && !filters.mine && !filters.category)
  const dishes = useOwnDishes(hasDishes && !filters.category ? words : '')

  const isFine = (item: Item): boolean => passes(item, filters, allergens)
  const onPhone = (list: FoodList): Item[] => (phone[list]?.items ?? []).map(foodItem).filter(isFine)
  const products = onPhone('products')
  return {
    items: {
      foods: onPhone('foods'),
      products: withNews((phone.products?.items ?? []).map(foodItem), online.items).filter(isFine),
      mine: [...dishes, ...onPhone('mine')],
    },
    queries,
    phone,
    online,
    hasProducts: canAsk || products.length > 0,
    isFine,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useOwnDishes(words: string): Item[] {
  const cooked = useLater(recipes.list, words ? {} : null)?.items
  return useMemo(() => {
    if (!words) return []
    return (cooked ?? []).filter(({ name }) => matches(name, words)).map((recipe) => ({ kind: 'recipe', recipe }))
  }, [words, cooked])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function usePhoneFoods(query: FoodListQuery | null): FoodPage | undefined {
  const page = useLater(foods.list, query && { query })
  const [shown, setShown] = useState<FoodPage>()
  if (query ? page && page !== shown : shown) setShown(page)
  return shown
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useSearchWords(initial: string): SearchWords {
  const [q, setQ] = useState(initial)
  const typed = q.trim()
  const settled = useDebounced(typed, TYPING_MS)
  const text = typed ? settled : ''
  const words = Math.min(typed.length, text.length) >= FEWEST_LETTERS_HERE ? text : ''
  return { q, setQ, typed, text, words }
}
