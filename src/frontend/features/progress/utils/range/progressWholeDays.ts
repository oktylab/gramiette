import type { ReadyEnergy } from '@/shared/schemas/energy/energy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function progressWholeDays<D extends { date: string }>(days: D[], energy: ReadyEnergy | null): D[] {
  if (!energy) return days
  const counted = new Set(
    energy.points.filter((point) => point.intake !== null && !point.low).map((point) => point.date),
  )
  const whole = days.filter((day) => counted.has(day.date))
  return whole.length ? whole : days
}
