import type { ReadyEnergy } from '@/contracts/energy'
import { isAnsweredToday } from '@/features/progress'
import { round10 } from '@/rules/energy/propose'

export interface EatNow {
  /** kcal a day from today on */
  kcal: number
  /** what stands between the plan and that number; null when it is the plan */
  held: { by: 'step' | 'keep' | 'pause'; kcal: number } | null
  /** the target a step goes on from; null when there is none */
  from: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where the sum ends. A check-in goes only part of the way to the plan, waits, or gives way to a pause, and once it is
// answered the target stands for the day.
export function eatNow(energy: ReadyEnergy): EatNow {
  const { advice, current, last } = energy
  const isDecided = !!energy.break || isAnsweredToday(energy)
  const kcal = (isDecided && current?.energy) || advice.energy
  const held = kcal - advice.plan.kcal
  // a target goes in tens, and that much is no step
  if (Math.abs(held) <= 10) return { kcal, held: null, from: null }
  if (energy.break) return { kcal, held: { by: 'pause', kcal: held }, from: null }
  const from = isAnsweredToday(energy) ? last?.previous.energy : current?.energy
  const isStep = from !== undefined && from !== kcal && round10(stepFrom(from, energy)) === kcal
  return { kcal, held: { by: isStep ? 'step' : 'keep', kcal: held }, from: isStep ? from : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stepFrom(from: number, { advice }: ReadyEnergy): number {
  return from + advice.trust * (advice.plan.kcal - from)
}
