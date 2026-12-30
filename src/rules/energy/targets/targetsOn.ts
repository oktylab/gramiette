import { weekdayOf } from '@/domain/days'
import { sum } from '@/domain/numbers'
import { KCAL_PER_G } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6]

const LEAST = 0.6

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
  weekdayKcal: number[] | null,
  base: MacroTargets | null,
  date: string,
): { targets: MacroTargets | null; delta: number } {
  if (base?.energy === undefined) return { targets: base, delta: 0 }
  const delta = weekDeltas(weekdayKcal, base.energy)[weekdayOf(date)] ?? 0
  return { targets: delta ? withEnergy(base, base.energy + delta, delta) : base, delta }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withEnergy(base: MacroTargets, energy: number, delta: number): MacroTargets {
  if (base.carbohydrate === undefined) return { ...base, energy }
  const carbohydrate = Math.round(base.carbohydrate + delta / KCAL_PER_G.carbohydrate)
  return { ...base, energy, carbohydrate: Math.max(0, carbohydrate) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weekDeltas(weekdayKcal: number[] | null, energy: number): number[] {
  const least = -Math.round(energy * (1 - LEAST))
  return WEEKDAYS.map((weekday) => Math.max(Math.round(weekdayKcal?.[weekday] ?? 0), least))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function balanceWeek(typed: number[]): number[] {
  const week = WEEKDAYS.map((weekday) => Math.round(typed[weekday] ?? 0))
  const surplus = sum(week)
  const isMeant = (kcal: number): boolean => kcal * surplus > 0
  const sharing = WEEKDAYS.filter((_, weekday) => week.every(isMeant) || !isMeant(week[weekday] ?? 0))
  const share = Math.trunc(surplus / sharing.length / 10) * 10
  const last = sharing.at(-1)
  return week.map((kcal, weekday) => {
    if (weekday === last) return kcal - (surplus - share * (sharing.length - 1))
    return sharing.includes(weekday) ? kcal - share : kcal
  })
}
