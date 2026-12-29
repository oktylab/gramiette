import { useState } from 'react'
import { history, type History } from '@/contracts/history'
import { useAnswer } from '@/page/api/useAnswer'
import type { AnswerState } from '@/page/api/useAnswerAt'
import type { Span } from '@/features/progress/range/range'

export type HistoryDay = History['days'][number]

// The last answer stays on screen while the next one is worked out.
export function useHistory(days: Span): AnswerState<History> {
  const { data, ...state } = useAnswer(history.get, { query: days })
  const [last, setLast] = useState(data)
  if (data && data !== last) setLast(data)
  return { ...state, data: data ?? last }
}
