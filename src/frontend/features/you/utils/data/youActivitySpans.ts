import type { DayRange } from '@/shared/schemas/profile/fields'
import { addDays } from '@/shared/utils/days'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youActivitySpans(moments: string[], today: string): DayRange[] {
  const first = moments.toSorted()[0]?.slice(0, 10)
  if (!first) return []
  const spans: DayRange[] = []
  for (let from = addDays(first, -1); from <= addDays(today, 1); from = addDays(from, 731))
    spans.push({ from, to: addDays(from, 730) })
  return spans
}
