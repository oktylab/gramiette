import type { foods } from '@/contracts/foods'
import type { Sent } from '@/core/endpoint'
import { plainText } from '@/domain/plainText'
import { type Item, itemName } from '@/components/food/item/items'
import type { FoodFilters } from './foodFilters'

// The foods of the tables, products with a barcode, and what is the person's own. They are never mixed.
export const FOOD_LISTS = ['foods', 'products', 'mine'] as const
export type FoodList = (typeof FOOD_LISTS)[number]

export type FoodListQuery = Sent<typeof foods.list>['query']

const PAGE_SIZE = 20

interface Wanted {
  /** empty until there is enough to search for */
  words: string
  filters: FoodFilters
  /** the ids of the food tables that are on, with commas between */
  tables: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What each list asks the phone for; null for one that has nothing to show.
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
  // A category is a shelf of the food tables: the other two have none.
  if (filters.category) return { foods: ofTables, products: null, mine: null }
  if (!words) return { foods: null, products: null, mine: null }
  return { foods: ofTables, products: { ...query, source: 'off' }, mine }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The list that is open until the person picks one: their own when they typed its very name, else the first with something.
export function likelyList(found: Record<FoodList, Item[]>, words: string, isAsking: boolean): FoodList {
  if (found.mine.some((item) => plainText(itemName(item)) === plainText(words))) return 'mine'
  return FOOD_LISTS.find((list) => found[list].length > 0) ?? (isAsking ? 'products' : 'foods')
}
