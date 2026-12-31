import type { T } from '@/shared/i18n/language/translator'
import { addDays } from '@/shared/utils/days'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import { clockCalendar } from './ClockCalendar'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dayName(
  fmt: Pick<FormatFmt, 'date'>,
  weekday: number,
  length: 'narrow' | 'short' | 'long' = 'short',
): string {
  return fmt.date(`2026-10-${18 + weekday}`, { weekday: length })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function relDay(date: string, t: T, dateText: FormatFmt['date']): string {
  const today = clockCalendar.localISO()
  if (date === today) return t('common.today')
  if (date === addDays(today, -1)) return t('common.yesterday')
  const isThisYear = date.slice(0, 4) === today.slice(0, 4)
  return dateText(date, { day: 'numeric', month: 'short', ...(!isThisYear && { year: 'numeric' }) })
}
