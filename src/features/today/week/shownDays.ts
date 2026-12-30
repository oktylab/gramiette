import { addDays, DAYS_A_WEEK } from '@/domain/days'

export const SEEN = 7

export const DAYS_TO_COME = 4

export const weekFrom = (from: string): { query: { from: string; to: string } } => ({
  query: { from, to: addDays(from, DAYS_A_WEEK - 1) },
})
