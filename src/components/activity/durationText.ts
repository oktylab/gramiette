import type { T } from '@/i18n'

// seconds in a minute, minutes in an hour
const MINUTE = 60
const HOUR = 60

// "45 min", "1 h 05".
export function durationText(seconds: number, t: T): string {
  if (seconds < MINUTE) return t('act.seconds', { n: Math.round(seconds) })
  const all = Math.round(seconds / MINUTE)
  if (all < HOUR) return t('act.minutes', { n: all })
  return t('act.hours', { h: Math.floor(all / HOUR), min: String(all % HOUR).padStart(2, '0') })
}
