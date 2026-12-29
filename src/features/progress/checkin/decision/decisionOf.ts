import type { ReadyEnergy } from '@/contracts/energy'
import { isAnsweredToday } from '@/features/progress/data/checkInDays'

// What the check-in asks of the person.
export interface DecisionToMake {
  /** kcal. Undefined when no target was ever set */
  now?: number
  /** kcal */
  next: number
  isChange: boolean
  /** something can be decided today */
  isOpen: boolean
  /** the goal is reached, so the next one is to stay there */
  switchesGoal: boolean
}

export function decisionOf(energy: ReadyEnergy): DecisionToMake {
  const { verdict } = energy.advice
  const now = energy.current?.energy
  const next = energy.proposed.energy ?? energy.advice.energy
  const isChange = now !== next
  const canAnswer = !energy.break && !isAnsweredToday(energy) && verdict !== 'learning'
  return {
    now,
    next,
    isChange,
    isOpen: canAnswer && (energy.due || isChange),
    switchesGoal: verdict === 'reached' && energy.goal?.kind !== 'maintain',
  }
}
