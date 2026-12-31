import type { QueryClient } from '@tanstack/react-query'
import { QUERY_TIMES } from '@/frontend/config/query/queryTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function queryOnQuiet(client: QueryClient, work: () => void): () => void {
  let next = setTimeout(look, QUERY_TIMES.quietMs)
  const unsubscribe = client.getQueryCache().subscribe(({ type }) => {
    if (type !== 'updated') return
    clearTimeout(next)
    next = setTimeout(look, QUERY_TIMES.quietMs)
  })
  function look(): void {
    if (client.isFetching()) return
    unsubscribe()
    work()
  }
  return () => {
    clearTimeout(next)
    unsubscribe()
  }
}
