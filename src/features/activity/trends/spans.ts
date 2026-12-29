import type { ActivityLine } from '@/contracts/activities'
import { addDays, DAYS_A_WEEK } from '@/domain/days'

export const SPANS = ['quarter', 'year'] as const
export type Span = (typeof SPANS)[number]

// The weeks of three months, and the months of a year.
const COUNTS = { quarter: 13, year: 12 } as const
const MONTHS = 12

export interface Bucket {
  /** its first day */
  from: string
  items: ActivityLine[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Weeks or months, the present one last. Those before somebody began are left out: they were not empty, only unknown.
export function bucketsOf(list: ActivityLine[], span: Span, thisWeek: string, today: string): Bucket[] {
  const starts = Array.from({ length: COUNTS[span] }, (_, i) => {
    const back = COUNTS[span] - 1 - i
    return span === 'year' ? monthBefore(today, back) : addDays(thisWeek, -back * DAYS_A_WEEK)
  })
  const buckets = starts.map((from, i) => {
    const next = starts[i + 1]
    return { from, items: list.filter(({ date }) => date >= from && (!next || date < next)) }
  })
  const first = buckets.findIndex(({ items }) => items.length)
  return first < 0 ? [] : buckets.slice(first)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function monthBefore(day: string, back: number): string {
  const [year = 0, month = 1] = day.split('-').map(Number)
  const months = year * MONTHS + month - 1 - back
  return `${Math.floor(months / MONTHS)}-${String((months % MONTHS) + 1).padStart(2, '0')}-01`
}
