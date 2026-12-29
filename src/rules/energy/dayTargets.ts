import type { UserSettings } from '@/config/settings/app'
import { type DayKind, type DaySchedule, type DaySwaps, SWAPS_KEPT } from '@/config/settings/dayTargets'
import { weekdayOf } from '@/domain/days'
import { KCAL_PER_G } from '@/domain/macros'
import { sum } from '@/domain/numbers'
import type { MacroTargets } from '@/domain/targets'

type Week = Pick<UserSettings, 'dayTargets' | 'daySwaps'>

interface TargetsOfDay {
  targets: MacroTargets | null
  /** kcal over or under the base */
  delta: number
  /** null when no schedule tells training from rest */
  training: boolean | null
  /** another kind of day than the schedule says */
  swapped: boolean
}

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6]
// However much the other days take, this share of the base is left: on a rest day, and on a day somebody typed.
const LEAST = { rest: 0.75, custom: 0.6 } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The targets as they count on one date. Training days get more food, rest days a little less, and the week adds up to
// what the targets say. A swap changes its own day and no other: whoever moves a session keeps the week, an extra one adds
// its food and a skipped one takes it away, because more or less was burned, and a day that was eaten never gets another
// target afterwards.
export function targetsOfDay({ dayTargets, daySwaps }: Week, base: MacroTargets | null, date: string): TargetsOfDay {
  const scheduled = scheduledKind(dayTargets, date)
  const kind = scheduled && (daySwaps[date] ?? scheduled)
  const day = { training: kind && kind === 'train', swapped: kind !== scheduled }
  if (base?.energy === undefined) return { ...day, targets: base, delta: 0 }
  const delta = kcalOff(dayTargets, base.energy, { weekday: weekdayOf(date), kind })
  return { ...day, targets: delta ? withEnergy(base, base.energy + delta, delta) : base, delta }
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
function kcalOff(schedule: DaySchedule, energy: number, day: { weekday: number; kind: DayKind | null }): number {
  if (!schedule.enabled) return 0
  if (schedule.source === 'custom')
    return Math.max(Math.round(schedule.perDay?.[day.weekday] ?? 0), -Math.round(energy * (1 - LEAST.custom)))
  const trainings = new Set(schedule.weekdays).size
  // with seven of one kind there is no day to take from or to give to
  if (!day.kind || trainings % WEEKDAYS.length === 0) return 0
  if (day.kind === 'train') return Math.round(schedule.extraKcal)
  const due = (schedule.extraKcal * trainings) / (WEEKDAYS.length - trainings)
  return Math.round(-Math.min(due, energy * (1 - LEAST.rest)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What each weekday gets, Sunday first. Their sum is what the week is off by, where the rest days cannot give all back.
export function weekDeltas(schedule: DaySchedule, energy: number): number[] {
  return WEEKDAYS.map((weekday) => {
    const kind = schedule.weekdays.includes(weekday) ? 'train' : 'rest'
    return kcalOff(schedule, energy, { weekday, kind })
  })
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null without a schedule, and in a week of amounts, which says nothing about training.
export function scheduledKind({ enabled, source, weekdays }: DaySchedule, date: string): DayKind | null {
  if (!enabled || source !== 'weekdays') return null
  return weekdays.includes(weekdayOf(date)) ? 'train' : 'rest'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null puts the day back on the schedule, and what the schedule says anyway is no swap.
export function withSwap({ dayTargets, daySwaps }: Week, date: string, kind: DayKind | null): DaySwaps {
  const swaps = new Map(Object.entries(daySwaps))
  swaps.delete(date)
  if (kind && kind !== scheduledKind(dayTargets, date)) swaps.set(date, kind)
  const dates = [...swaps.keys()].sort().slice(-SWAPS_KEPT)
  return Object.fromEntries(dates.map((day) => [day, swaps.get(day)]))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One truth for how often someone trains: the fixed weekdays while they are switched on, else the number that was typed.
export function trainingsAWeek({
  trainingDays,
  settings: { dayTargets },
}: {
  trainingDays: number | null
  settings: Pick<UserSettings, 'dayTargets'>
}): number {
  return fixedTrainings(dayTargets) ?? trainingDays ?? 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null when no weekday is fixed for training.
export function fixedTrainings({ enabled, source, weekdays }: DaySchedule): number | null {
  return enabled && source === 'weekdays' && weekdays.length ? new Set(weekdays).size : null
}
