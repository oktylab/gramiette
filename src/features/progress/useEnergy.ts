import { energy, type EnergyState } from '@/contracts/energy'
import { useAnswer } from '@/page/api/useAnswer'
import type { AnswerState } from '@/page/api/useAnswerAt'
import { localISO } from '@/page/format/days'

export function useEnergy(): AnswerState<EnergyState> {
  return useAnswer(energy.get, { query: { date: localISO() } })
}
