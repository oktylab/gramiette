import type { ReadyEnergy } from '@/contracts/energy'
import type { Goal } from '@/contracts/goals'
import type { Reading } from '@/contracts/readings'
import { daysBetween } from '@/domain/days'
import { tenths } from '@/domain/numbers'
import { timeSpan } from '@/features/progress/amounts/timeSpan'
import { wayAhead } from '@/features/progress/range/range'
import { signed } from '@/page/format/amountText'
import type { Fmt } from '@/page/format/makeFormat'
import { heldKg, type Values, type WeightChart } from './weightChart'

export interface WeightFacts {
  items: [Reading, ...Reading[]]
  energy: ReadyEnergy | null
  goal: Goal | null
  today: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function arrivalOf({ energy, goal }: WeightFacts): string | null {
  if (!energy || !goal?.targetKg || heldKg(goal)) return null
  return wayAhead(energy.forecast).date
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function change(dates: string[], values: Values): { by: number; days: number } | null {
  const known = dates.flatMap((date, i) => {
    const value = values[i]
    return typeof value === 'number' ? [{ date, value }] : []
  })
  const first = known[0]
  const last = known.at(-1)
  if (!first || !last || first === last) return null
  return { by: last.value - first.value, days: daysBetween(first.date, last.date) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function within(values: Values, heldKg: number, share: number): { inside: number; of: number } {
  const known = values.filter((value) => value !== null)
  return { inside: known.filter((value) => Math.abs(value - heldKg) <= heldKg * share).length, of: known.length }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function changeFact({ past, line }: WeightChart, fmt: Fmt, locale: string): { time: string; by: string } | null {
  const moved = change(past, line)
  if (!moved) return null
  const by = tenths(fmt.weightValue(moved.by))
  return { time: timeSpan(moved.days, locale), by: signed(by, (size) => `${fmt.num(size, 1)} ${fmt.weightUnit}`) }
}
