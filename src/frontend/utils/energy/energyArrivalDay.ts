import { daysBetween, yearOf } from '@/shared/utils/days'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energyArrivalDay(date: string, today: string, fmt: FormatFmt): string {
  const isNear = yearOf(date) === yearOf(today) || daysBetween(today, date) < 300
  return fmt.date(date, { day: 'numeric', month: 'long', ...(isNear ? {} : { year: 'numeric' }) })
}
