import { useInfiniteQuery, keepPreviousData } from '@tanstack/react-query'
import type { FoodListQuery } from '@/frontend/utils/foods/foodFilters'
import type { LoggedFood } from '@/shared/schemas/foods/foods'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodPages {
  first: LoggedFood[]
  more: LoggedFood[]
  hasMore: boolean
  loadMore: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodPages(asked: FoodListQuery | null): FoodPages {
  const { data, hasNextPage, fetchNextPage } = useInfiniteQuery({
    ...foodQueries.list(asked ?? {}),
    enabled: asked !== null,
    placeholderData: keepPreviousData,
  })
  const [first, ...rest] = asked && data ? data.pages : []
  return {
    first: first?.items ?? [],
    more: rest.flatMap(({ items }) => items),
    hasMore: asked !== null && hasNextPage,
    loadMore: () => void fetchNextPage(),
  }
}
