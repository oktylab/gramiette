import {
  DAYS_AHEAD,
  MAX_REMINDERS,
  PROTEIN_ENOUGH,
  PROTEIN_GAP_G,
  WATER_BEHIND_ML,
  WATER_DAYS_AHEAD,
  WEEK_SUMMARY_AT,
} from '@/config/reminders'
import type { UserSettings } from '@/config/settings/app'
import { addDays, dayOf, weekdaysFrom } from '@/domain/days'
import type { Reminder } from '@/domain/reminders'
import { minutesOf } from './clock'
import { inQuietHours } from './quietHours'
import { waterBehind } from './waterBehind'
import { weekSummary } from './weekSummary'

export interface DayState {
  logged: boolean
  /** with an entry that is no drink */
  hasFood: boolean
  /** the meals, by id, that have something in them */
  meals: Set<string>
  weighed: boolean
  drankMl: number
  /** null when no food of the day states it */
  kcal: number | null
  /** null when no food of the day states it */
  protein: number | null
  target: { water?: number; protein?: number } | null
}

export interface ReminderState {
  settings: UserSettings
  /** days ahead are empty, but have their targets */
  day: (date: string) => DayState
  doses: (date: string) => { name: string; time: string; taken: boolean }[]
}

interface Moment {
  at: Date
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every change in the app plans them again. So a reminder can be exact: when nothing was logged since, what it says is
// still true.
export function planReminders(state: ReminderState, now: Date): Reminder[] {
  const { quietHours } = state.settings
  const midnights = Array.from(
    { length: DAYS_AHEAD },
    (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i),
  )
  return midnights
    .flatMap((midnight, i) => [
      ...(i < WATER_DAYS_AHEAD ? water(state, midnight) : []),
      ...supplements(state, midnight),
      ...meals(state, midnight),
      ...once(state, midnight),
    ])
    .filter(({ at }) => at > now && !inQuietHours(quietHours, at.getHours() * 60 + at.getMinutes()))
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_REMINDERS)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function moment({ settings }: ReminderState, midnight: Date, minutes: number): Moment {
  const at = new Date(midnight.getFullYear(), midnight.getMonth(), midnight.getDate(), 0, minutes)
  return { at, date: dayOf(at, settings.dayStartHour) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Counted from the start of the window, so that planning again never pushes a reminder away.
function water(state: ReminderState, midnight: Date): Reminder[] {
  const { enabled, everyMin, ...window } = state.settings.waterReminders
  if (!enabled) return []
  const from = minutesOf(window.from)
  const to = minutesOf(window.to)
  const reminders: Reminder[] = []
  for (let minutes = from + everyMin; minutes <= to; minutes += everyMin) {
    const when = moment(state, midnight, minutes)
    const { drankMl, target } = state.day(when.date)
    const goalMl = target?.water ?? 0
    if (waterBehind({ minutes, from, to, goalMl, drankMl, behindMl: WATER_BEHIND_ML }))
      reminders.push({ kind: 'water', ...when, drankMl, goalMl })
  }
  return reminders
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every time of the day once, with every name due then.
function supplements(state: ReminderState, midnight: Date): Reminder[] {
  if (!state.settings.supplementReminders) return []
  const date = dayOf(midnight)
  const open = state.doses(date).filter(({ taken }) => !taken)
  return [...Map.groupBy(open, ({ time }) => time)].map(([time, doses]) => ({
    kind: 'supplements',
    at: moment(state, midnight, minutesOf(time)).at,
    date,
    names: [...new Set(doses.map(({ name }) => name))],
  }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function meals(state: ReminderState, midnight: Date): Reminder[] {
  const { mealSlots, mealReminders } = state.settings
  return mealSlots.flatMap(({ id, name }) => {
    const reminder = mealReminders[id]
    if (!reminder?.enabled) return []
    const when = moment(state, midnight, minutesOf(reminder.time))
    return state.day(when.date).meals.has(id) ? [] : [{ kind: 'meal' as const, ...when, meal: name }]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What comes at most once a day.
function once(state: ReminderState, midnight: Date): Reminder[] {
  const { logReminder, weighInReminder, proteinNudge, weeklySummary, weekStart } = state.settings
  const reminders: Reminder[] = []
  const at = (time: string): Moment & { day: DayState } => {
    const when = moment(state, midnight, minutesOf(time))
    return { ...when, day: state.day(when.date) }
  }
  if (logReminder.enabled) {
    const { day, ...when } = at(logReminder.time)
    if (!day.logged) reminders.push({ kind: 'log', ...when })
  }
  if (weighInReminder.enabled) {
    const { day, ...when } = at(weighInReminder.time)
    if (!day.weighed) reminders.push({ kind: 'weigh', ...when })
  }
  if (proteinNudge.enabled) {
    const { day, ...when } = at(proteinNudge.time)
    const gap = proteinGap(day)
    if (gap) reminders.push({ kind: 'protein', ...when, gap })
  }
  if (weeklySummary && midnight.getDay() === weekdaysFrom(weekStart).at(-1)) {
    const { day: _day, ...when } = at(WEEK_SUMMARY_AT)
    // the seven days that are over: this one still has its evening
    const week = [7, 6, 5, 4, 3, 2, 1].map((daysAgo) => state.day(addDays(when.date, -daysAgo)))
    reminders.push({ kind: 'week', ...when, summary: weekSummary(week) })
  }
  return reminders
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Grams short of the target; null when that is little or not known, and on a day without food, which is for the log reminder.
function proteinGap({ hasFood, protein, target }: DayState): number | null {
  if (!hasFood || protein === null || !target?.protein) return null
  const gap = Math.round(target.protein - protein)
  return protein >= target.protein * PROTEIN_ENOUGH || gap < PROTEIN_GAP_G ? null : gap
}
