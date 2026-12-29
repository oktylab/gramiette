import { weekdayOf } from '@/domain/days'
import { KCAL_PER_G } from '@/domain/macros'
import { sum } from '@/domain/numbers'
import type { MacroTargets } from '@/domain/targets'

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6]
// However little was typed for a day, this share of the target is left.
const LEAST = 0.6

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The targets as they count on one date, and the kcal they are over or under the ones that were set.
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
// Carbohydrate carries the difference; protein and fat do not move.
function withEnergy(base: MacroTargets, energy: number, delta: number): MacroTargets {
  if (base.carbohydrate === undefined) return { ...base, energy }
  const carbohydrate = Math.round(base.carbohydrate + delta / KCAL_PER_G.carbohydrate)
  return { ...base, energy, carbohydrate: Math.max(0, carbohydrate) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What each weekday gets, Sunday first. Their sum is what the week is off by.
export function weekDeltas(weekdayKcal: number[] | null, energy: number): number[] {
  const least = -Math.round(energy * (1 - LEAST))
  return WEEKDAYS.map((weekday) => Math.max(Math.round(weekdayKcal?.[weekday] ?? 0), least))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Brings typed days back to the total of the week. The days a person made larger stay as they are when the week has too
// much, the smaller ones when it has too little; the others share the difference in tens, and the last takes the rest.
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
