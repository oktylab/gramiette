import { z } from 'zod'

export const LAST_DAY = '9999-12-31'

export const DAYS_A_WEEK = 7

export const SECOND_MS = 1000

export const HOUR_MS = 3_600_000

const DAY = 24 * HOUR_MS

const FIRST = { monday: 1, saturday: 6, sunday: 0 } as const

export const CalendarDay = z.iso.date()

export const isDay = (text: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(text)

const at = (iso: string): number => Date.parse(iso + 'T12:00:00Z')

export const addDays = (iso: string, n: number): string => new Date(at(iso) + n * DAY).toISOString().slice(0, 10)

export const daysBetween = (from: string, to: string): number => Math.round((at(to) - at(from)) / DAY)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function eachDate(from: string, to: string): string[] {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

export const yearOf = (iso: string): number => Number(iso.slice(0, 4))

export const monthOf = (iso: string): string => iso.slice(0, 7)

export const weekdayOf = (iso: string): number => new Date(at(iso)).getUTCDay()

export type WeekStart = keyof typeof FIRST

export const weekdaysFrom = (start: WeekStart): number[] =>
  Array.from({ length: DAYS_A_WEEK }, (_, i) => (FIRST[start] + i) % DAYS_A_WEEK)

export const weekOf = (iso: string, start: WeekStart): string =>
  addDays(iso, -((weekdayOf(iso) - FIRST[start] + DAYS_A_WEEK) % DAYS_A_WEEK))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dayOf(at: Date, dayStartHour = 0): string {
  const moment = new Date(at.getFullYear(), at.getMonth(), at.getDate(), at.getHours() - dayStartHour, at.getMinutes())
  const twoDigits = (n: number): string => String(n).padStart(2, '0')
  return `${moment.getFullYear()}-${twoDigits(moment.getMonth() + 1)}-${twoDigits(moment.getDate())}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function phoneToday(said: string | null | undefined, now = new Date()): string {
  const utc = now.toISOString().slice(0, 10)
  const possible = [utc, addDays(utc, 1), addDays(utc, -1)]
  return possible.find((date) => date === said) ?? utc
}
