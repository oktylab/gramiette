import { history, type History } from '@/contracts/history'
import { useData } from '@/page/api/useData'
import type { Span } from '@/features/progress/range/range'

export type HistoryDay = History['days'][number]

export function useHistory(days: Span): History {
  return useData(history.get, { query: days })
}
