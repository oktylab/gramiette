import type { UserSettings } from '@/config/settings/app'
import { minutesOf } from '@/domain/clock'
import { dayOf } from '@/domain/days'
import type { Reminder } from '@/domain/reminders'

const DAYS_AHEAD = 14

const WATER_DAYS_AHEAD = 3

const MAX_REMINDERS = 400

const WATER_BEHIND_ML = 250

export interface DayState {
  meals: Set<string>
  weighed: boolean
  drankMl: number
  target: { water?: number } | null
}

export interface ReminderState {
  settings: UserSettings
  day: (date: string) => DayState
}

interface Moment {
  at: Date
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

interface Water {
  minutes: number
  from: number
  to: number
  goalMl: number
  drankMl: number
  behindMl: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function waterBehind({ minutes, from, to, goalMl, drankMl, behindMl }: Water): boolean {
  if (to <= from || minutes < from || minutes > to || goalMl <= 0 || drankMl >= goalMl) return false
  return (goalMl * (minutes - from)) / (to - from) - drankMl >= behindMl
}
