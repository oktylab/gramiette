import { sourcesOn, tablesOn } from '@/shared/calculations/foods/foodSources'
import { useApp } from '@/frontend/hooks/app/useApp'
import {
  type FoodFilters,
  type FoodList,
  type FoodListQuery,
  listQueries,
  passes,
} from '@/frontend/utils/foods/foodFilters'
import { type FoodItem, withNews } from '@/frontend/utils/foods/foodItem'
import { useFoodOnline } from './useFoodOnline'
import { type FoodPages, useFoodPages } from './useFoodPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodWanted {
  typed: string
  words: string
  filters: FoodFilters
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodFound {
  items: Record<FoodList, FoodItem[]>
  queries: Record<FoodList, FoodListQuery | null>
  phone: Record<FoodList, FoodPages>
  online: ReturnType<typeof useFoodOnline>
  hasProducts: boolean
  isFine: (item: FoodItem) => boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodFound({ typed, words, filters }: FoodWanted): FoodFound {
  const { foodSources, allergens } = useApp().user.settings
  const tables = [...tablesOn(foodSources), 'csv'].join(',')
  const queries = listQueries({ words, filters, tables })
  const phone = {
    foods: useFoodPages(queries.foods),
    products: useFoodPages(queries.products),
    mine: useFoodPages(queries.mine),
  }
  const canAsk = sourcesOn(foodSources).includes('off')
  const online = useFoodOnline(typed, canAsk && !filters.mine && !filters.category)
  const isFine = (item: FoodItem): boolean => passes(item, filters, allergens)
  const onPhone = (list: FoodList): FoodItem[] => phone[list].first.filter(isFine)
  const products = onPhone('products')
  return {
    items: {
      foods: onPhone('foods'),
      products: withNews(phone.products.first, online.items).filter(isFine),
      mine: onPhone('mine'),
    },
    queries,
    phone,
    online,
    hasProducts: canAsk || products.length > 0,
    isFine,
  }
}
