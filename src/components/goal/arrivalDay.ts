import { daysBetween } from '@/domain/days'
import type { Fmt } from '@/page/format/format'

// A date this near needs no year.
const NEAR_DAYS = 300

// The day on which a goal weight is reached, in words.
export function arrivalDay(date: string, today: string, fmt: Fmt): string {
  const isNear = date.slice(0, 4) === today.slice(0, 4) || daysBetween(today, date) < NEAR_DAYS
  return fmt.date(date, { day: 'numeric', month: 'long', ...(isNear ? {} : { year: 'numeric' }) })
}
