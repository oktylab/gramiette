import type { ActivityLine } from '@/contracts/activities'
import { addDays, DAYS_A_WEEK } from '@/domain/days'
import { sum } from '@/domain/numbers'

const WEEKS = 8

// The seconds of each of the last weeks, this one at the end.
export function weekSeconds(list: Pick<ActivityLine, 'date' | 'seconds'>[], thisWeek: string): number[] {
  return Array.from({ length: WEEKS }, (_, i) => {
    const from = addDays(thisWeek, (i + 1 - WEEKS) * DAYS_A_WEEK)
    const to = addDays(from, DAYS_A_WEEK)
    return sum(list.filter(({ date }) => date >= from && date < to).map(({ seconds }) => seconds))
  })
}
