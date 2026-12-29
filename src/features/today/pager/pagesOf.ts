import { addDays } from '@/domain/days'

export interface DayPage {
  date: string
  place: 'prev' | 'here' | 'next'
}

export interface Shown {
  here: string
  /** the day that is on its way out, on the side it came from; it may be far from `here` */
  leaving: string | null
}

// The shown day with one on each side. After today there is none.
export function pagesOf({ here, leaving }: Shown, hasBeside: boolean, today: string): DayPage[] {
  const before = leaving && leaving < here ? leaving : hasBeside && addDays(here, -1)
  const after = leaving && leaving > here ? leaving : hasBeside && addDays(here, 1)
  return [
    ...(before ? [{ date: before, place: 'prev' as const }] : []),
    { date: here, place: 'here' },
    ...(after && after <= today ? [{ date: after, place: 'next' as const }] : []),
  ]
}
