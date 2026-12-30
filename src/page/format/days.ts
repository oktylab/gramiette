import { addDays, HOUR_MS } from '@/domain/days'
import type { T } from '@/i18n'
import type { Fmt } from './makeFormat'

const FIRST_SUNDAY = 18

const LATEST_START = 6

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dayName(fmt: Pick<Fmt, 'date'>, day: number, weekday: 'narrow' | 'short' | 'long' = 'short'): string {
  return fmt.date(`2026-10-${FIRST_SUNDAY + day}`, { weekday })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class Calendar {
  private startHour = 0

  readonly setDayStart = (hour = 0): void => {
    this.startHour = hour > 0 && hour <= LATEST_START ? Math.floor(hour) : 0
  }

  readonly localISO = (moment = new Date(Date.now() - this.startHour * HOUR_MS)): string => {
    const two = (value: number): string => String(value).padStart(2, '0')
    return `${moment.getFullYear()}-${two(moment.getMonth() + 1)}-${two(moment.getDate())}`
  }
}

export const { localISO, setDayStart } = new Calendar()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function relDay(
  date: string,
  t: T,
  dateText: (date: string, options: Intl.DateTimeFormatOptions) => string,
): string {
  const today = localISO()
  if (date === today) return t('common.today')
  if (date === addDays(today, -1)) return t('common.yesterday')
  const isThisYear = date.slice(0, 4) === today.slice(0, 4)
  return dateText(date, { day: 'numeric', month: 'short', ...(!isThisYear && { year: 'numeric' }) })
}
