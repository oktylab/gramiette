import { sourcesOn, tablesOn } from '@/config/foodSources'
import type { FoodPage } from '@/contracts/foods'
import { useApp } from '@/page/app/useApp'
import { foodItem, type Item, withNews } from '@/components/food/item/items'
import { type FoodFilters, passes } from './filter/foodFilters'
import { type FoodList, type FoodListQuery, listQueries } from './filter/foodLists'
import { type OnlineFoods, useOnlineFoods } from './online/useOnlineFoods'
import { useOwnDishes } from './useOwnDishes'
import { usePhoneFoods } from './usePhoneFoods'

interface Asked {
  typed: string
  /** what was typed once it can be searched for, else empty */
  words: string
  filters: FoodFilters
  hasDishes: boolean
}

interface FoundFoods {
  items: Record<FoodList, Item[]>
  queries: Record<FoodList, FoodListQuery | null>
  phone: Record<FoodList, FoodPage | undefined>
  online: OnlineFoods
  /** the list of products is worth offering */
  hasProducts: boolean
  isFine: (item: Item) => boolean
}

export function useFoundFoods({ typed, words, filters, hasDishes }: Asked): FoundFoods {
  const { foodSources, allergens } = useApp().user.settings
  // What was imported from a file is no table, but is looked for like one.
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
