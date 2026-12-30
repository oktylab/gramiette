import { avoidedIn } from '@/components/food/item/avoided'
import { type Item, itemName } from '@/components/food/item/item'
import { foods } from '@/contracts/foods'
import { recentSearches } from '@/contracts/recentSearches'
import type { Sent } from '@/core/endpoint'
import { productCode } from '@/domain/barcode'
import { plainText } from '@/domain/text'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import type { FoodSearch, OnlineFoods, Search } from './useFoodSearch'

export const NO_FILTERS: FoodFilters = { complete: false, safe: false, protein: false, mine: false, category: null }

export const FILTER_SWITCHES = ['protein', 'complete', 'safe'] as const

export const FOOD_LISTS = ['foods', 'products', 'mine'] as const

export const FEWEST_LETTERS_HERE = 2

const COMPLETE = 0.75

const PAGE_SIZE = 20

export interface FoodFilters {
  complete: boolean
  safe: boolean
  protein: boolean
  mine: boolean
  category: string | null
}

export type FoodList = (typeof FOOD_LISTS)[number]

export type FoodListQuery = Sent<typeof foods.list>['query']

interface Wanted {
  words: string
  filters: FoodFilters
  tables: string
}

type Online = FoodSearch['online']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function passes(item: Item, { safe, complete }: FoodFilters, avoided: string[]): boolean {
  if (item.kind !== 'food') return true
  const { scores, completeness } = item.food
  if (safe && avoidedIn(scores, avoided)?.ids.length) return false
  return !complete || completeness >= COMPLETE
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function listQueries({ words, filters, tables }: Wanted): Record<FoodList, FoodListQuery | null> {
  const query: FoodListQuery = {
    pageSize: PAGE_SIZE,
    q: words || undefined,
    complete: filters.complete ? 'true' : undefined,
    sort: filters.protein ? 'protein' : undefined,
    category: filters.category ?? undefined,
  }
  const mine: FoodListQuery = { ...query, mine: 'true' }
  if (filters.mine) return { foods: null, products: null, mine }
  const ofTables: FoodListQuery = { ...query, source: tables }
  if (filters.category) return { foods: ofTables, products: null, mine: null }
  if (!words) return { foods: null, products: null, mine: null }
  return { foods: ofTables, products: { ...query, source: 'off' }, mine }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function likelyList(found: Record<FoodList, Item[]>, words: string, isAsking: boolean): FoodList {
  if (found.mine.some((item) => plainText(itemName(item)) === plainText(words))) return 'mine'
  return FOOD_LISTS.find((list) => found[list].length > 0) ?? (isAsking ? 'products' : 'foods')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function barcodeIn(text: string): string | null {
  return /^[\d\s]{8,}$/.test(text) ? (productCode(text)?.main ?? null) : null
}

export const isSameSearch = (one: Search | null, other: Search | null): boolean =>
  one?.words === other?.words && one?.retries === other?.retries

export const onlineOf = (tab: FoodList, { isAsking, error, retry }: OnlineFoods): Online =>
  tab === 'products' ? { busy: isAsking, error, retry } : { busy: false, error: null, retry }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function rememberWords(words: string): void {
  if (words.length < FEWEST_LETTERS_HERE) return
  ask(foods.list, { query: { q: words, pageSize: 1, remember: '1' } }).then(
    () => invalidate(recentSearches),
    () => undefined,
  )
}
