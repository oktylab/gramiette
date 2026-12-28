import { useState } from 'react'
import { type DayTargets, targets } from '@/contracts/targets'
import type { AnswerState } from '@/page/api/useAnswerAt'
import { useAnswer } from '@/page/api/useAnswer'
import { localISO } from '@/page/format/days'

export function useTargetsToday(): AnswerState<DayTargets> {
  const [date] = useState(() => localISO())
  return useAnswer(targets.get, { query: { date } })
}
