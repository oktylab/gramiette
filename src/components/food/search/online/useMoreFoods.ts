import { useState } from 'react'
import { foods, type LoggedFood } from '@/contracts/foods'
import { pathTo } from '@/core/endpoint'
import { ask } from '@/page/api/ask'
import type { FoodListQuery } from '@/components/food/search/filter/foodLists'

interface More {
  /** the search these belong to */
  search: string
  page: number
  items: LoggedFood[]
  hasMore: boolean
  isLoading: boolean
}

// The pages after the first one of a list; a new search begins without them.
export function useMoreFoods(query: FoodListQuery | null): { more: More | null; loadMore: () => Promise<void> } {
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
