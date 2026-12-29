import { DAYS_A_WEEK } from '@/domain/days'
import type { HistoryDay } from '@/features/progress/data/useHistory'

// The empty days before the diary began are not part of it, but a week is always drawn.
export function fromFirstLogged(days: HistoryDay[]): HistoryDay[] {
  const first = days.findIndex((day) => day.logged)
  return first < 0 ? days : days.slice(Math.min(first, Math.max(0, days.length - DAYS_A_WEEK)))
}
