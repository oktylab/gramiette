import { DAYS_AHEAD, MAX_REMINDERS, WATER_BEHIND_ML, WATER_DAYS_AHEAD } from '@/config/reminders'
import type { UserSettings } from '@/config/settings/app'
import { dayOf } from '@/domain/days'
import type { Reminder } from '@/domain/reminders'
import { minutesOf } from './clock'
import { waterBehind } from './waterBehind'

export interface DayState {
  /** the meals, by id, that have something in them */
  meals: Set<string>
  weighed: boolean
  drankMl: number
  target: { water?: number } | null
}

export interface ReminderState {
  settings: UserSettings
  /** days ahead are empty, but have their targets */
  day: (date: string) => DayState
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
  const midnights = Array.from(
    { length: DAYS_AHEAD },
    (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i),
  )
  return midnights
    .flatMap((midnight, i) => [
      ...(i < WATER_DAYS_AHEAD ? water(state, midnight) : []),
      ...meals(state, midnight),
      ...weighIn(state, midnight),
    ])
    .filter(({ at }) => at > now)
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
function weighIn(state: ReminderState, midnight: Date): Reminder[] {
  const { enabled, time } = state.settings.weighInReminder
  if (!enabled) return []
  const when = moment(state, midnight, minutesOf(time))
  return state.day(when.date).weighed ? [] : [{ kind: 'weigh', ...when }]
}
