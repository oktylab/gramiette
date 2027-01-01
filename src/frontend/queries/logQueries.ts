import { queryOptions } from '@tanstack/react-query'
import { QUERY_TIMES } from '@/frontend/config/query/queryTimes'
import { logPlacesHere } from '@/frontend/services/log/logPlacesHere'
import { log } from '@/shared/core/Log'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const logQueries = {
  pieces: () =>
    queryOptions({
      queryKey: ['logs', 'pieces'],
      queryFn: async () => {
        log.flush()
        return (await logPlacesHere()).pieces()
      },
      staleTime: QUERY_TIMES.nothingMs,
      gcTime: QUERY_TIMES.nothingMs,
    }),
}
