import { matchQuery, type Query, type QueryClient } from '@tanstack/react-query'
import type { QueryStart } from '@/frontend/types/query'
import { QUERY_TIMES } from '@/frontend/config/query/queryTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function queryRefresh(client: QueryClient, invalidates: readonly QueryStart[]): Promise<void> {
  const cache = client.getQueryCache()
  const isOld = (query: Query): boolean => invalidates.some((queryKey) => matchQuery({ queryKey }, query))
  const askedBefore = cache
    .findAll({ fetchStatus: 'fetching', predicate: isOld })
    .filter((query) => query.state.data === undefined || !query.isActive())
  await client.invalidateQueries({ predicate: isOld })
  if (askedBefore.length) {
    await Promise.allSettled(askedBefore.map((query) => query.promise))
    await client.refetchQueries({ predicate: (query) => askedBefore.includes(query) })
  }
  const lately = cache
    .findAll({ type: 'inactive', stale: true, predicate: isOld })
    .filter(({ state }) => state.data !== undefined)
    .toSorted((one, other) => other.state.dataUpdatedAt - one.state.dataUpdatedAt)
    .slice(0, QUERY_TIMES.askedAhead)
  await Promise.all(lately.map(({ queryKey }) => client.refetchQueries({ queryKey, exact: true })))
}
