import { addDays, HOUR_MS } from '@/domain/days'
import type { T } from '@/i18n'

const LATEST_START = 6

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Which day it is for this person. When theirs starts at 4, a snack at 01:30 still belongs to the evening before.
class Calendar {
  private startHour = 0

  readonly setDayStart = (hour = 0): void => {
    this.startHour = hour > 0 && hour <= LATEST_START ? Math.floor(hour) : 0
  }

  // The date of a moment as it is written on the wall. Without a moment it is the person's today.
  readonly localISO = (moment = new Date(Date.now() - this.startHour * HOUR_MS)): string => {
    const two = (value: number): string => String(value).padStart(2, '0')
    return `${moment.getFullYear()}-${two(moment.getMonth() + 1)}-${two(moment.getDate())}`
  }

  // The moment of a time (HH:MM) on a day of theirs: before their day starts, it is the night after it.
  readonly momentOn = (day: string, time: string): Date =>
    new Date(`${Number(time.slice(0, 2)) < this.startHour ? addDays(day, 1) : day}T${time}:00`)
}

export const { localISO, momentOn, setDayStart } = new Calendar()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// HH:MM on the wall.
export function timeOf(moment: Date): string {
  return moment.toTimeString().slice(0, 5)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "Today" and "Yesterday", else a short date.
export function relDay(
  date: string,
  t: T,
  dateText: (date: string, options: Intl.DateTimeFormatOptions) => string,
): string {
  const today = localISO()
  if (date === today) return t('common.today')
  if (date === addDays(today, -1)) return t('common.yesterday')
  return dateText(date, { day: 'numeric', month: 'short', year: 'numeric' })
}
