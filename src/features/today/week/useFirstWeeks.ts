import { rings } from '@/contracts/rings'
import { addDays, DAYS_A_WEEK } from '@/domain/days'
import { useData } from '@/page/api/useData'
import { weekFrom } from './weekFrom'

// The week of the shown day and the one before it: every day that is seen at first. The line waits for them, and for none
// that a finger rolls to.
export function useFirstWeeks(from: string): void {
  useData(rings.list, weekFrom(from))
  useData(rings.list, weekFrom(addDays(from, -DAYS_A_WEEK)))
}
