import type { UserSettings } from '@/config/settings/app'
import { minutesOf } from '@/rules/days/clock'

type Day = Pick<UserSettings, 'mealSlots' | 'dayStartHour'>

const DAY_MIN = 24 * 60
const LATER = [
  ['lunch', '10:00'],
  ['dinner', '15:00'],
  ['snacks', '21:00'],
] as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The hours of a usual meal that is not there go to the one at its place in the list.
export function usualStarts({ mealSlots, dayStartHour }: Day): Record<string, string> {
  const ids = mealSlots.map(({ id }) => id)
  const hours = [['breakfast', `0${dayStartHour}:00`] as const, ...LATER]
  const starts: Record<string, string> = {}
  for (const [index, [usual, time]] of hours.entries()) {
    const place = Math.round((index / (hours.length - 1)) * (ids.length - 1))
    const id = ids.includes(usual) ? usual : ids[place]
    if (id && !Object.hasOwn(starts, id)) starts[id] = time
  }
  return starts
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mealStarts(day: Day): Record<string, string> {
  const own = day.mealSlots.flatMap(({ id, from }) => (from ? [[id, from] as const] : []))
  return { ...usualStarts(day), ...Object.fromEntries(own) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The meal that started last; before the first one of the day that is the last of the evening before.
export function mealAt(day: Day, now = new Date()): string {
  const minute = now.getHours() * 60 + now.getMinutes()
  const sinceStart = (time: string): number => (minute - minutesOf(time) + DAY_MIN) % DAY_MIN
  const [id] = Object.entries(mealStarts(day)).reduce((latest, meal) =>
    sinceStart(meal[1]) <= sinceStart(latest[1]) ? meal : latest,
  )
  return id
}
