import { WEIGHTS_DAYS_BACK } from '@/config/body'
import { type Reading, readings } from '@/contracts/readings'
import { addDays } from '@/domain/days'
import { useAnswer } from '@/page/api/useAnswer'
import type { AnswerState } from '@/page/api/useAnswerAt'
import { localISO } from '@/page/format/days'

// Every weight there is, the oldest first.
export function useWeights(): AnswerState<{ items: Reading[] }> {
  const today = localISO()
  return useAnswer(readings.list, { query: { from: addDays(today, -WEIGHTS_DAYS_BACK), to: today, kind: 'weight' } })
}
