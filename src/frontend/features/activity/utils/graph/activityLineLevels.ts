import { ACTIVITY_LINE } from '@/frontend/features/activity/config/activityMap'
import { clamp } from '@/shared/utils/numbers'
import type { MapShownWay } from '@/frontend/schemas/map/mapView'
import { activityClockText } from '@/frontend/features/activity/utils/view/activityClockText'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import { activityProfile } from '@/frontend/features/activity/utils/graph/activityProfile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityScale {
  low: string
  high: string | null
  from: number
  to: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityLevels {
  levels: ReadonlyMap<number, number>
  low: number
  high: number
  ends: [number, number]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function levelsOf({ track, at }: MapShownWay, shows: 'speed' | 'height'): ActivityLevels | null {
  const profile = activityProfile(track)
  const values = shows === 'speed' ? profile.speeds : profile.heights
  if (!values?.length) return null
  const sorted = [...values].sort((one, other) => one - other)
  const [first, last] = shows === 'speed' ? [0.05, 0.95] : [0, 1]
  const valueAt = (share: number): number => sorted[Math.round(share * (sorted.length - 1))] ?? 0
  const [low, high] = [valueAt(first), valueAt(last)]
  const middle = (low + high) / 2
  const wide = Math.max(high - low, ACTIVITY_LINE.leastSpan[shows])
  const levels = new Map(at.map((id, i) => [id, clamp(0.5 + ((values[i] ?? 0) - middle) / wide, 0, 1)]))
  return { levels, low, high: sorted.at(-1) ?? high, ends: [middle - wide / 2, middle + wide / 2] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function timesOf({ track }: MapShownWay, began: number, fmt: FormatFmt): ActivityScale {
  const timeAt = (seconds: number): string => fmt.time(new Date(began + seconds * 1000))
  const [first = 0, last = 0] = [track.t[0], track.t.at(-1)]
  const [start, finish] = [timeAt(first), timeAt(last)]
  const [low, high] = start === finish ? [activityClockText(0), activityClockText(last - first)] : [start, finish]
  return { low, high, from: 0, to: 1 }
}
