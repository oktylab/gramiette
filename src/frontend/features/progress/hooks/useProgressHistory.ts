import { useSuspenseQuery } from '@tanstack/react-query'
import type { History } from '@/shared/schemas/diary/history'
import type { ProgressSpan } from '@/frontend/features/progress/utils/range/progressRange'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { useDeferredValue } from 'react'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useProgressHistory(days: ProgressSpan): History {
  const from = useDeferredValue(days.from)
  const to = useDeferredValue(days.to)
  return useSuspenseQuery(diaryQueries.history({ from, to })).data
}
