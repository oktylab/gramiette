import type { Intake, IntakeInput } from '@/contracts/intakes'
import type { StackItem } from '@/contracts/stack'
import { nextDose } from './nextDose'

// An earlier dose once more on that day, as its next open one. Null when the product was deleted.
export function sameDose(
  { supplementId, servings, countsTowardTotals }: Pick<Intake, 'supplementId' | 'servings' | 'countsTowardTotals'>,
  date: string,
  stack: Pick<StackItem, 'supplementId' | 'today'>[],
  takenAt: string,
): IntakeInput | null {
  if (!supplementId) return null
  const item = stack.find((line) => line.supplementId === supplementId)
  return { supplementId, servings, date, takenAt, scheduledTime: nextDose(item), countsTowardTotals }
}
