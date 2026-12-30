import { DAYS_A_WEEK, monthOf } from '@/domain/days'

const MOST_COLUMNS = 92

type Bucket = 'day' | 'week' | 'month'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bucketOf(days: number): Bucket {
  if (days <= MOST_COLUMNS) return 'day'
  return days > MOST_COLUMNS * DAYS_A_WEEK ? 'month' : 'week'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function buckets(dates: string[], weekOf: (iso: string) => string): string[][] {
  const size = bucketOf(dates.length)
  if (size === 'day') return dates.map((date) => [date])
  const startOf = size === 'month' ? monthOf : weekOf
  const together = new Map<string, string[]>()
  for (const date of dates) {
    const start = startOf(date)
    together.set(start, [...(together.get(start) ?? []), date])
  }
  return [...together.values()]
}
