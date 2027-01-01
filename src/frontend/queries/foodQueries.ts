import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import type { Sent } from '@/shared/core/endpoint'
import { favourites } from '@/shared/schemas/foods/favourites'
import { foods } from '@/shared/schemas/foods/foods'
import { photos } from '@/shared/schemas/foods/photos'
import { products } from '@/shared/schemas/foods/products'
import { recentSearches } from '@/shared/schemas/foods/recentSearches'
import { servings } from '@/shared/schemas/foods/servings'
import { sources } from '@/shared/schemas/foods/sources'
import { ask } from '@/frontend/services/api/apiRequest'
import { QUERY_KINDS } from '@/frontend/config/query/queryKinds'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const foodQueries = {
  get: (id: string) =>
    queryOptions({ queryKey: ['foods', 'get', id], queryFn: () => ask(foods.get, { params: { id } }) }),
  own: () => queryOptions({ queryKey: ['foods', 'own'], queryFn: () => ask(foods.own, {}) }),
  categories: () => queryOptions({ queryKey: ['foods', 'categories'], queryFn: () => ask(foods.categories, {}) }),
  list: (asked: Sent<typeof foods.list>['query']) =>
    infiniteQueryOptions({
      queryKey: ['foods', 'list', asked],
      queryFn: ({ pageParam: page }) => ask(foods.list, { query: { ...asked, page } }),
      initialPageParam: 1,
      getNextPageParam: ({ page, hasMore }) => (hasMore ? page + 1 : undefined),
      ...QUERY_KINDS.passing,
    }),
  deleted: () =>
    queryOptions({
      queryKey: ['foods', 'list', 'deleted'],
      queryFn: () => ask(foods.list, { query: { archived: 'true', pageSize: 50 } }),
    }),
  favourites: () => queryOptions({ queryKey: ['favourites', 'list'], queryFn: () => ask(favourites.list, {}) }),
  servings: () => queryOptions({ queryKey: ['servings', 'list'], queryFn: () => ask(servings.list, {}) }),
  sources: () => queryOptions({ queryKey: ['sources', 'list'], queryFn: () => ask(sources.list, {}) }),
  recentSearches: () =>
    queryOptions({ queryKey: ['recentSearches', 'list'], queryFn: () => ask(recentSearches.list, {}) }),
  photo: (id: string) =>
    queryOptions({
      queryKey: ['photos', 'get', id],
      queryFn: () => ask(photos.get, { params: { id } }),
      ...QUERY_KINDS.passing,
    }),
  products: (words: string, isAgain: boolean) =>
    queryOptions({
      queryKey: ['products', 'search', words, isAgain],
      queryFn: ({ signal }) => ask(products.search, { body: { q: words, again: isAgain } }, signal),
      ...QUERY_KINDS.internet,
    }),
}
