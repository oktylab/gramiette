import { addDays, daysBetween } from '@/domain/days'

export const RANGES = ['7', '30', '90', '365', 'goal', 'all', 'own'] as const
export type Range = (typeof RANGES)[number]

export const USUAL_RANGE: Range = '30'
const LAST_DAYS = ['7', '30', '90', '365'] as const
// As far back as one question to the engine may go.
const MOST_DAYS = 730

export interface Span {
  from: string
  to: string
}

// So many days, the last of them `end`.
export const lastDays = (count: number, end: string): Span => ({ from: addDays(end, 1 - count), to: end })

export interface RangeFacts {
  today: string
  /** the first day of which anything is known */
  first: string | null
  /** the day the goal began */
  goalFrom: string | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Only what would show something else than the others. One alone is no choice.
export function rangesFor({ today, first, goalFrom }: RangeFacts): Range[] {
  if (!first) return []
  const known = daysBetween(first, today) + 1
  const last = LAST_DAYS.filter((days) => Number(days) < known)
  if (!last.length) return goalFrom ? ['goal', 'all'] : []
  return [...last, ...(goalFrom ? ['goal' as const] : []), 'all', 'own']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function chosenOf(wanted: Range, offered: Range[]): Range {
  return offered.includes(wanted) ? wanted : 'all'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Its days up to `end`: today, or yesterday where only finished days count.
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
