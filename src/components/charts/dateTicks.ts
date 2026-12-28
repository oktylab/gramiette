import { daysBetween } from '@/domain/days'

export interface DateTick {
  /** the place among the dates */
  i: number
  /** how the date is written: a day of a month, or the month alone */
  kind: 'day' | 'month'
}

const LONG_DAYS = 60
const MOST_DAYS = 3

// Which dates have a name under the axis: a few days of a short stretch, else the first days of months.
export function dateTicks(dates: string[], room: number): DateTick[] {
  const [first, last] = [dates[0], dates.at(-1)]
  if (!first || !last) return []
  if (dates.length === 1) return [{ i: 0, kind: 'day' }]
  const most = Math.max(2, room)
  const months = dates.flatMap((date, i) => (date.endsWith('-01') ? [i] : []))
  if (daysBetween(first, last) >= LONG_DAYS && months.length >= 2) {
    // Counted from the end, so that the last month always has its name.
    const every = Math.ceil(months.length / most)
    return months.filter((_, k) => (months.length - 1 - k) % every === 0).map((i) => ({ i, kind: 'month' }))
  }
  const count = Math.min(most, MOST_DAYS, dates.length)
  const gap = (dates.length - 1) / (count - 1)
  return Array.from({ length: count }, (_, k) => ({ i: Math.round(k * gap), kind: 'day' }))
}
