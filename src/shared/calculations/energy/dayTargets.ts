import type { MacroTargets } from '@/shared/schemas/energy/targets'
import { LIMITS } from '@/shared/config/energy/limits'
import { weekdayOf } from '@/shared/utils/days'
import { sum } from '@/shared/utils/numbers'
import { KCAL_PER_G } from '@/shared/config/nutrients/nutrients'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function targetRowOn<Row extends { effectiveFrom: string }>(history: Row[], date: string): Row | null {
  return history.findLast(({ effectiveFrom }) => effectiveFrom <= date) ?? history[0] ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function targetsOn(
  history: { effectiveFrom: string; targets: MacroTargets }[],
  date: string,
): MacroTargets | null {
  return targetRowOn(history, date)?.targets ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function targetsOfDay(
  weekdayKcal: readonly number[] | null,
  base: MacroTargets | null,
  date: string,
): { targets: MacroTargets | null; delta: number } {
  if (base?.energy === undefined) return { targets: base, delta: 0 }
  const delta = weekDeltas(weekdayKcal, base.energy)[weekdayOf(date)] ?? 0
  return { targets: delta ? withEnergy(base, base.energy + delta, delta) : base, delta }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weekDeltas(weekdayKcal: readonly number[] | null, energy: number): number[] {
  const least = -Math.round(energy * (1 - LIMITS.dayLeast))
  return Array.from({ length: 7 }, (_, weekday) => Math.max(Math.round(weekdayKcal?.[weekday] ?? 0), least))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function balanceWeek(typed: readonly number[]): number[] {
  const week = Array.from({ length: 7 }, (_, weekday) => Math.round(typed[weekday] ?? 0))
  const surplus = sum(week)
  const isMeant = (kcal: number): boolean => kcal * surplus > 0
  const sharing = week.flatMap((kcal, weekday) => (week.every(isMeant) || !isMeant(kcal) ? [weekday] : []))
  const share = Math.trunc(surplus / sharing.length / 10) * 10
  const last = sharing.at(-1)
  return week.map((kcal, weekday) => {
    if (weekday === last) return kcal - (surplus - share * (sharing.length - 1))
    return sharing.includes(weekday) ? kcal - share : kcal
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withEnergy(base: MacroTargets, energy: number, delta: number): MacroTargets {
  if (base.carbohydrate === undefined) return { ...base, energy }
  const carbohydrate = Math.round(base.carbohydrate + delta / KCAL_PER_G.carbohydrate)
  return { ...base, energy, carbohydrate: Math.max(0, carbohydrate) }
}
