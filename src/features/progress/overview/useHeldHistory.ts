import { useState } from 'react'
import type { History } from '@/contracts/history'
import { useHistory } from '@/features/progress/useHistory'
import type { AnswerState } from '@/page/api/useAnswerAt'

// The last answer stays on screen while the next one is worked out.
export function useHeldHistory(days: number): AnswerState<History> {
  const { data, ...state } = useHistory(days)
  const [last, setLast] = useState(data)
  if (data && data !== last) setLast(data)
  return { ...state, data: data ?? last }
}
