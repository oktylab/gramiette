import { addDays, DAYS_A_WEEK } from '@/domain/days'

// What the rings of a week are asked with.
export const weekFrom = (from: string): { query: { from: string; to: string } } => ({
  query: { from, to: addDays(from, DAYS_A_WEEK - 1) },
})
