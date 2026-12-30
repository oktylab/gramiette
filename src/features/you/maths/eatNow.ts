import type { ReadyEnergy } from '@/contracts/energy'
import { round10 } from '@/domain/numbers'
import { isAnsweredToday } from '@/features/progress'

interface EatNow {
  kcal: number
  held: { by: 'step' | 'keep'; kcal: number } | null
  from: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function eatNow(energy: ReadyEnergy): EatNow {
  const { advice, current, last } = energy
  const isDecided = isAnsweredToday(energy)
  const kcal = (isDecided && current?.energy) || advice.energy
  const held = kcal - advice.plan.kcal
  if (Math.abs(held) <= 10) return { kcal, held: null, from: null }
  const from = isAnsweredToday(energy) ? last?.previous.energy : current?.energy
  const isStep = from !== undefined && from !== kcal && round10(stepFrom(from, energy)) === kcal
  return { kcal, held: { by: isStep ? 'step' : 'keep', kcal: held }, from: isStep ? from : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stepFrom(from: number, { advice }: ReadyEnergy): number {
  return from + advice.trust * (advice.plan.kcal - from)
}
