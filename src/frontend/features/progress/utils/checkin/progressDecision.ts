import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { isAnsweredToday } from '@/frontend/utils/energy/energyVerdict'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ProgressDecisionToMake {
  now: number | undefined
  next: number
  isChange: boolean
  isOpen: boolean
  switchesGoal: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function progressDecision(energy: ReadyEnergy): ProgressDecisionToMake {
  const { verdict } = energy.advice
  const now = energy.current?.energy
  const next = energy.proposed.energy ?? energy.advice.energy
  const isChange = now !== next
  const canAnswer = !isAnsweredToday(energy) && verdict !== 'learning'
  return {
    now,
    next,
    isChange,
    isOpen: canAnswer && (energy.due || isChange),
    switchesGoal: verdict === 'reached' && energy.goal?.kind !== 'maintain',
  }
}
