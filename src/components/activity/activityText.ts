import { KMH } from '@/domain/units'
import { BY_SPEED } from '@/config/activity'
import type { ActivityLine } from '@/contracts/activities'
import type { T } from '@/i18n'
import type { WayText } from '@/page/format/wayText'

const MINUTE = 60

const HOUR = 60

const PARTS = [
  { until: 5, part: 'night' },
  { until: 12, part: 'morning' },
  { until: 18, part: 'afternoon' },
  { until: 22, part: 'evening' },
  { until: 24, part: 'night' },
] as const

type Gone = Pick<ActivityLine, 'kind' | 'startedAt' | 'distanceM' | 'seconds'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function durationText(seconds: number, t: T): string {
  if (seconds < MINUTE) return t('act.seconds', { n: Math.round(seconds) })
  const all = Math.round(seconds / MINUTE)
  if (all < HOUR) return t('act.minutes', { n: all })
  return t('act.hours', { h: Math.floor(all / HOUR), min: String(all % HOUR).padStart(2, '0') })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function resultText({ distanceM }: Pick<ActivityLine, 'distanceM'>, way: WayText): string {
  const { value, unit } = way.far(distanceM)
  return `${value} ${unit}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function titleOf({ kind, startedAt, distanceM, seconds }: Gone, t: T): string {
  const isFast = distanceM * KMH >= seconds * BY_SPEED.walksBelow
  const onFoot = isFast ? 'run' : 'walk'
  const what = t(`act.name.${kind === 'bike' ? 'ride' : onFoot}`)
  const hour = new Date(startedAt).getHours()
  const { part } = PARTS.find(({ until }) => hour < until) ?? PARTS[0]
  const title = t(`act.at.${part}`, { what: what.toLowerCase() })
  return title.charAt(0).toUpperCase() + title.slice(1)
}
