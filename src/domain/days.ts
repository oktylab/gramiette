const DAY = 86_400_000

// Noon, so that no clock change ever skips or doubles a day.
const at = (iso: string): number => Date.parse(iso + 'T12:00:00Z')

export const addDays = (iso: string, n: number): string => new Date(at(iso) + n * DAY).toISOString().slice(0, 10)

// Negative when `to` is the earlier one.
export const daysBetween = (from: string, to: string): number => Math.round((at(to) - at(from)) / DAY)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function eachDate(from: string, to: string): string[] {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

export const yearOf = (iso: string): number => Number(iso.slice(0, 4))

// 2026-10 of 2026-10-31.
export const monthOf = (iso: string): string => iso.slice(0, 7)

// 0 is Sunday, 6 is Saturday.
export const weekdayOf = (iso: string): number => new Date(at(iso)).getUTCDay()

const FIRST = { monday: 1, saturday: 6, sunday: 0 } as const
export type WeekStart = keyof typeof FIRST

export const weekdaysFrom = (start: WeekStart): number[] => Array.from({ length: 7 }, (_, i) => (FIRST[start] + i) % 7)
export const weekOf = (iso: string, start: WeekStart): string =>
  addDays(iso, -((weekdayOf(iso) - FIRST[start] + 7) % 7))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The date a moment counts for on the phone: before the hour the person's day starts it is still the day before.
export function dayOf(at: Date, dayStartHour = 0): string {
  const moment = new Date(at.getFullYear(), at.getMonth(), at.getDate(), at.getHours() - dayStartHour, at.getMinutes())
  const twoDigits = (n: number): string => String(n).padStart(2, '0')
  return `${moment.getFullYear()}-${twoDigits(moment.getMonth() + 1)}-${twoDigits(moment.getDate())}`
}
