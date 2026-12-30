import type { Forecast } from '@/contracts/energy'
import { addDays, daysBetween } from '@/domain/days'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/makeFormat'

export const RANGES = ['7', '30', '90', '365', 'goal', 'all', 'own'] as const

export const USUAL_RANGE: Range = '30'

const LAST_DAYS = ['7', '30', '90', '365'] as const

const MOST_DAYS = 730

export interface Way {
  date: string | null
  days: { date: string; kg: number }[]
}

export type Range = (typeof RANGES)[number]

export interface Span {
  from: string
  to: string
}

export interface RangeFacts {
  today: string
  first: string | null
  goalFrom: string | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wayAhead({ asNow, date, days }: Forecast): Way {
  return asNow ?? { date, days }
}

export const lastDays = (count: number, end: string): Span => ({ from: addDays(end, 1 - count), to: end })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function rangesFor({ today, first, goalFrom }: RangeFacts): Range[] {
  if (!first) return []
  const known = daysBetween(first, today) + 1
  const last = LAST_DAYS.filter((days) => Number(days) < known)
  if (!last.length) return []
  return [...last, ...(goalFrom ? ['goal' as const] : []), 'all', 'own']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function chosenOf(wanted: Range, offered: Range[]): Range {
  return offered.includes(wanted) ? wanted : 'all'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function spanOf(range: Range, { first, goalFrom }: RangeFacts, own: Span | null, end: string): Span {
  const oldest = addDays(end, 1 - MOST_DAYS)
  const until = (from: string, to = end): Span => {
    const last = to < end ? to : end
    const since = from > oldest ? from : oldest
    return { from: since < last ? since : last, to: last }
  }
  if (range === 'goal') return until(goalFrom ?? end)
  if (range === 'all') return until(first ?? end)
  if (range === 'own') return own ? until(own.from, own.to) : lastDays(Number(USUAL_RANGE), end)
  return lastDays(Number(range), end)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function spanDates({ from, to }: Span, fmt: Fmt): [from: string, to: string] {
  const isOneYear = from.slice(0, 4) === to.slice(0, 4)
  const day = (date: string): string =>
    fmt.date(date, { day: 'numeric', month: 'short', ...(isOneYear ? {} : { year: 'numeric' }) })
  return [day(from), day(to)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function spanWords(span: Span, fmt: Fmt, t: T): string {
  const [from, to] = spanDates(span, fmt)
  return from === to ? to : t('progress.range.span', { from, to })
}
