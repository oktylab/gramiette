import type { ChartValues } from '@/frontend/schemas/chartFrame'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { Goal } from '@/shared/schemas/energy/goals'
import type { Reading } from '@/shared/schemas/body/readings'
import { daysBetween } from '@/shared/utils/days'
import { tenths } from '@/shared/utils/numbers'
import { progressTimeSpan } from '@/frontend/features/progress/utils/range/progressTimeSpan'
import { wayAhead } from '@/frontend/features/progress/utils/range/progressRange'
import { signed } from '@/frontend/utils/format/formatAmountText'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import { heldKg, type ProgressWeightLine } from '@/frontend/features/progress/utils/charts/progressWeightChart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ProgressWeightFacts {
  items: [Reading, ...Reading[]]
  energy: ReadyEnergy | null
  goal: Goal | null
  today: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function arrivalOf({ energy, goal }: ProgressWeightFacts): string | null {
  if (!energy || !goal?.targetKg || heldKg(goal)) return null
  return wayAhead(energy.forecast).date
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function change(dates: string[], values: ChartValues): { by: number; days: number } | null {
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
export function within(values: ChartValues, heldKg: number, share: number): { inside: number; of: number } {
  const known = values.filter((value) => value !== null)
  return { inside: known.filter((value) => Math.abs(value - heldKg) <= heldKg * share).length, of: known.length }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function changeFact(
  { past, line }: ProgressWeightLine,
  fmt: FormatFmt,
  locale: string,
): { time: string; by: string } | null {
  const moved = change(past, line)
  if (!moved) return null
  const by = tenths(fmt.weightValue(moved.by))
  return {
    time: progressTimeSpan(moved.days, locale),
    by: signed(by, (size) => `${fmt.num(size, 1)} ${fmt.weightUnit}`),
  }
}
