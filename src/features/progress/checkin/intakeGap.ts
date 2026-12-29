import type { ReadyEnergy } from '@/contracts/energy'
import { addDays } from '@/domain/days'
import { mean } from '@/domain/numbers'
import type { HistoryDay } from '@/features/progress/data/useHistory'
import { round10 } from '@/rules/energy/propose'

// Up to this share of the target nobody ate "more" or "less".
const NOTICEABLE = 0.1
const LEAST_DAYS = 5

// kcal a day eaten above the targets of the same days, below 0 when under them. Null when it cannot be the reason.
export function intakeGap(
  { points, today }: Pick<ReadyEnergy, 'points' | 'today'>,
  days: Pick<HistoryDay, 'date' | 'targets'>[],
  windowDays: number,
): number | null {
  const from = addDays(today, -windowDays)
  const targetOf = new Map(days.map((day) => [day.date, day.targets?.energy]))
  const counted = points.flatMap(({ date, intake }) => {
    const target = targetOf.get(date)
    return date >= from && intake !== null && target ? [{ off: intake - target, target }] : []
  })
  if (counted.length < LEAST_DAYS) return null
  const off = mean(counted.map((day) => day.off))
  const target = mean(counted.map((day) => day.target))
  return Math.abs(off) > target * NOTICEABLE ? round10(off) : null
}
