import type { ActivityRow, NewActivityRow } from '@/backend/database/tables/activities'
import { addDays, dayOf, daysBetween } from '@/shared/utils/days'
import { type Way, wayRow } from './wayRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wayAgain(
  { date, startedAt }: Pick<ActivityRow, 'date' | 'startedAt'>,
  way: Way,
): Partial<NewActivityRow> {
  const days = daysBetween(dayOf(startedAt), dayOf(way.startedAt))
  return { ...wayRow(way), date: addDays(date, days) }
}
