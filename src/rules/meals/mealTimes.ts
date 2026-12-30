import type { UserSettings } from '@/config/settings/app'
import { AppError } from '@/core/errors'
import { minutesOf } from '@/domain/clock'
import { DRINKS_SLOT } from '@/domain/entries'

const DAY_MIN = 24 * 60

const LATER = [
  ['lunch', '10:00'],
  ['dinner', '15:00'],
  ['snacks', '21:00'],
] as const

type Meals = Pick<UserSettings, 'mealSlots'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function knownSlot({ mealSlots }: Meals, id: string): boolean {
  return id === DRINKS_SLOT || mealSlots.some((slot) => slot.id === id)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function assertSlot(meals: Meals, id: string): void {
  if (!knownSlot(meals, id)) throw new AppError('unknown_meal', `Unknown meal "${id}"`)
}

type Day = Pick<UserSettings, 'mealSlots' | 'dayStartHour'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function mealAt(day: Day, now = new Date()): string {
  const minute = now.getHours() * 60 + now.getMinutes()
  const sinceStart = (time: string): number => (minute - minutesOf(time) + DAY_MIN) % DAY_MIN
  const [id] = Object.entries(mealStarts(day)).reduce((latest, meal) =>
    sinceStart(meal[1]) <= sinceStart(latest[1]) ? meal : latest,
  )
  return id
}
