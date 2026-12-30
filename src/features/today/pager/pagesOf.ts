import { addDays } from '@/domain/days'

export interface DayPage {
  date: string
  place: 'prev' | 'here' | 'next'
}

export interface Shown {
  here: string
  leaving: string | null
}

export function pagesOf({ here, leaving }: Shown, hasBeside: boolean, today: string): DayPage[] {
  const beside = (days: 1 | -1): string | null => (hasBeside ? addDays(here, days) : null)
  const before = leaving && leaving < here ? leaving : beside(-1)
  const after = leaving && leaving > here ? leaving : beside(1)
  return [
    ...(before ? [{ date: before, place: 'prev' as const }] : []),
    { date: here, place: 'here' },
    ...(after && after <= today ? [{ date: after, place: 'next' as const }] : []),
  ]
}
