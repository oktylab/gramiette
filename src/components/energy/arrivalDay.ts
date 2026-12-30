import { daysBetween, yearOf } from '@/domain/days'
import type { Fmt } from '@/page/format/makeFormat'

const NEAR_DAYS = 300

export function arrivalDay(date: string, today: string, fmt: Fmt): string {
  const isNear = yearOf(date) === yearOf(today) || daysBetween(today, date) < NEAR_DAYS
  return fmt.date(date, { day: 'numeric', month: 'long', ...(isNear ? {} : { year: 'numeric' }) })
}
