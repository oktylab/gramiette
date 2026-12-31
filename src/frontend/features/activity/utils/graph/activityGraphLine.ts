import { ACTIVITY_GRAPH } from '@/frontend/features/activity/config/activityGraph'
import { ACTIVITY_LINE } from '@/frontend/features/activity/config/activityMap'
import { KMH } from '@/shared/config/system/units'
import type { ActivityLevels } from '@/frontend/features/activity/utils/graph/activityLineLevels'
import type { T } from '@/shared/i18n/language/translator'
import type { FormatWayText } from '@/frontend/utils/format/formatWayText'
import type { ActivityProfile } from '@/frontend/features/activity/utils/graph/activityProfile'
import type { ActivityGraphBar } from '@/frontend/features/activity/utils/parts/activityWayBars'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Gone {
  metres: number
  seconds: number
  profile: ActivityProfile
  levels: ActivityLevels
  t: T
  way: FormatWayText
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityGraphLine {
  xs: number[]
  hill?: ActivityHill
  bars?: ActivityGraphBar[]
  say: (i: number) => string
  sayAll: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityHill {
  values: number[]
  least: number
  fromZero: boolean
  ends: [number, number]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function speedAlong({ metres, seconds, profile, levels, t, way }: Gone): ActivityGraphLine {
  const { along: xs, speeds: values } = profile
  const speed = (kmh: number): string => `${way.speed(kmh)} ${way.speedUnit}`
  return {
    xs,
    hill: { values, least: 0, fromZero: true, ends: levels.ends },
    say: (i) => speed(values[i] ?? 0),
    sayAll: t('activity.graph.mean', { what: speed(seconds ? (metres / seconds) * KMH : 0) }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function heightAlong({ profile, levels, t, way }: Omit<Gone, 'metres' | 'seconds'>): ActivityGraphLine {
  const { along: xs, heights } = profile
  const values = heights ?? []
  const [lowest, highest] = [way.height(Math.min(...values)), way.height(Math.max(...values))]
  return {
    xs,
    hill: { values, least: ACTIVITY_LINE.leastSpan.height, fromZero: false, ends: levels.ends },
    say: (i) => way.height(values[i] ?? 0),
    sayAll: lowest === highest ? lowest : t('activity.graph.from', { from: lowest, to: highest }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawnPlaces(count: number): number[] {
  const { points } = ACTIVITY_GRAPH
  if (count <= points) return Array.from({ length: count }, (_, i) => i)
  return Array.from({ length: points }, (_, i) => Math.round((i * (count - 1)) / (points - 1)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nearestTo(xs: number[], x: number): number {
  let [low, high] = [0, xs.length - 1]
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2)
    if ((xs[middle] ?? 0) <= x) low = middle
    else high = middle
  }
  return x - (xs[low] ?? 0) <= (xs[high] ?? 0) - x ? low : high
}
