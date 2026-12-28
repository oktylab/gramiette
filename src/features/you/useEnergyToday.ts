import { useState } from 'react'
import { energy, type EnergyState } from '@/contracts/energy'
import type { AnswerState } from '@/page/api/useAnswerAt'
import { useAnswer } from '@/page/api/useAnswer'
import { localISO } from '@/page/format/days'

export function useEnergyToday(): AnswerState<EnergyState> {
  const [date] = useState(() => localISO())
  return useAnswer(energy.get, { query: { date } })
}
