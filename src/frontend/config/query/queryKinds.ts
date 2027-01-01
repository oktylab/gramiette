import type { DefaultOptions } from '@tanstack/react-query'
import { QUERY_TIMES } from './queryTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const QUERY_KINDS = {
  usual: {
    networkMode: 'always',
    staleTime: QUERY_TIMES.freshMs,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  },
  passing: { gcTime: QUERY_TIMES.lookupMs },
  internet: { staleTime: QUERY_TIMES.lookupMs, gcTime: QUERY_TIMES.lookupMs },
  kept: { staleTime: Infinity },
  fixed: { staleTime: 'static' },
} as const satisfies Record<string, DefaultOptions['queries']>
