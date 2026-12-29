import type { ReadyEnergy } from '@/contracts/energy'

// The days an average rests on: without those that were only logged in part, or look so while nobody has said. With none
// whole, all of them.
export function wholeDays<D extends { date: string }>(days: D[], energy: ReadyEnergy | null): D[] {
  if (!energy) return days
  const counted = new Set(
    energy.points.filter((point) => point.intake !== null && !point.low).map((point) => point.date),
  )
  const whole = days.filter((day) => counted.has(day.date))
  return whole.length ? whole : days
}
