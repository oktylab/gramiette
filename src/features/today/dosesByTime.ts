import type { Intake } from '@/contracts/intakes'
import type { StackItem } from '@/contracts/stack'
import { filledDoses } from '@/rules/supplements/filledDoses'

export type Dose = StackItem['today']['doses'][number] & { item: StackItem }

interface Planned {
  time: string
  item: { supplementId: string; today: { doses: { time: string }[] } }
}

export interface DoseTime {
  time: string
  doses: Dose[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dosesByTime(items: readonly StackItem[]): DoseTime[] {
  const doses = items.flatMap((item) => item.today.doses.map((dose) => ({ item, ...dose })))
  const times = [...new Set(doses.map(({ time }) => time))].sort((a, b) => a.localeCompare(b))
  return times.map((time) => ({ time, doses: doses.filter((dose) => dose.time === time) }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function keyOf({ item, time }: Pick<Dose, 'item' | 'time'>): string {
  return `${item.id} ${time}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function intakeOf<I extends Pick<Intake, 'supplementId' | 'scheduledTime'>>(
  { item, time }: Planned,
  intakes: readonly I[],
): I | undefined {
  const times = item.today.doses.map((dose) => dose.time)
  const own = intakes.filter(({ supplementId }) => supplementId === item.supplementId)
  return filledDoses(times, own)[times.indexOf(time)]
}
