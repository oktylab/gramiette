import { ACTIVITY_DAY_PARTS } from '@/frontend/config/activity'
import { KMH } from '@/shared/config/system/units'
import { BY_SPEED } from '@/shared/config/activity/activity'
import type { ActivityLine } from '@/shared/schemas/activity/activities'
import type { T } from '@/shared/i18n/language/translator'
import type { FormatWayText } from '@/frontend/utils/format/formatWayText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Gone = Pick<ActivityLine, 'kind' | 'startedAt' | 'distanceM' | 'seconds'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function durationText(seconds: number, t: T): string {
  if (seconds < 60) return t('activity.seconds', { n: Math.round(seconds) })
  const all = Math.round(seconds / 60)
  if (all < 60) return t('activity.minutes', { n: all })
  return t('activity.hours', { h: Math.floor(all / 60), min: String(all % 60).padStart(2, '0') })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function resultText({ distanceM }: Pick<ActivityLine, 'distanceM'>, way: FormatWayText): string {
  const { value, unit } = way.far(distanceM)
  return `${value} ${unit}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function titleOf({ kind, startedAt, distanceM, seconds }: Gone, t: T): string {
  const isFast = distanceM * KMH >= seconds * BY_SPEED.walksBelow
  const onFoot = isFast ? 'run' : 'walk'
  const what = t(`activity.name.${kind === 'bike' ? 'ride' : onFoot}`)
  const hour = new Date(startedAt).getHours()
  const { part } = ACTIVITY_DAY_PARTS.find(({ until }) => hour < until) ?? ACTIVITY_DAY_PARTS[0]
  const title = t(`activity.at.${part}`, { what: what.toLowerCase() })
  return title.charAt(0).toUpperCase() + title.slice(1)
}
