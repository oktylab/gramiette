import { DAYS_A_WEEK } from '@/domain/days'
import type { SupplementSchedule } from '@/domain/supplements'
import type { T } from '@/i18n'
import { dayName } from '@/page/format/dayName'
import type { Fmt } from '@/page/format/format'
import { nameOf } from './times'

const WORKDAYS = 5
const WEEKEND = [0, 6]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Without the dose: "every morning", "morning, evening, Mon Wed Fri", "no fixed time, weekdays".
export function whenText(schedule: SupplementSchedule | null, t: T, fmt: Fmt): string {
  if (!schedule) return t('supplements.noTime')
  const { times, days } = schedule
  const isDaily = days.length === 0 || days.length === DAYS_A_WEEK
  if (!isDaily) return `${timesText(times, t)}, ${daysText(days, t, fmt)}`
  const only = times.length === 1 ? nameOf(times[0] ?? '') : undefined
  return only ? t(`supplements.every.${only}`) : timesText(times, t)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function timesText(times: string[], t: T): string {
  if (!times.length) return t('supplements.noTime')
  return times
    .map((time) => {
      const name = nameOf(time)
      return name ? t(`supplements.time.${name}`).toLowerCase() : time
    })
    .join(', ')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function daysText(days: number[], t: T, fmt: Fmt): string {
  const chosen = fmt.weekdays.filter((day) => days.includes(day))
  const free = chosen.filter((day) => WEEKEND.includes(day)).length
  if (chosen.length === WORKDAYS && !free) return t('supplements.weekdays')
  if (chosen.length === WEEKEND.length && free === WEEKEND.length) return t('supplements.weekends')
  return chosen.map((day) => dayName(fmt, day)).join(' ')
}
