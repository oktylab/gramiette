import { history, type History } from '@/contracts/history'
import { addDays } from '@/domain/days'
import { useAnswer } from '@/page/api/useAnswer'
import type { AnswerState } from '@/page/api/useAnswerAt'
import { localISO } from '@/page/format/days'

export type HistoryDay = History['days'][number]

// The last `days` finished days: today is not over yet, it would pull every average down.
export function useHistory(days: number): AnswerState<History> {
  const yesterday = addDays(localISO(), -1)
  return useAnswer(history.get, { query: { from: addDays(yesterday, 1 - days), to: yesterday } })
}
