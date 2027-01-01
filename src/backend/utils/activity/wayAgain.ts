import type { ActivityRow, NewActivityRow } from '@/backend/database/tables/activities'
import { addDays, dayOf, daysBetween } from '@/shared/utils/days'
import { type Way, wayKept } from '@/shared/calculations/activity/way/wayKept'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wayAgain(
  { date, startedAt }: Pick<ActivityRow, 'date' | 'startedAt'>,
  way: Way,
): Partial<NewActivityRow> {
  const days = daysBetween(dayOf(startedAt), dayOf(way.startedAt))
  return { ...wayKept(way), date: addDays(date, days) }
}
