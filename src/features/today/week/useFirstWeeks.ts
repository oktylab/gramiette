import { rings } from '@/contracts/rings'
import { addDays, DAYS_A_WEEK } from '@/domain/days'
import { useData } from '@/page/api/useData'
import { weekFrom } from './shownDays'

export function useFirstWeeks(from: string): void {
  useData(rings.list, weekFrom(from))
  useData(rings.list, weekFrom(addDays(from, -DAYS_A_WEEK)))
}
