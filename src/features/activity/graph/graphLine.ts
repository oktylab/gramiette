import { KMH } from '@/domain/units'
import type { Levels } from '@/features/activity/line/levelsOf'
import type { T } from '@/i18n'
import type { WayText } from '@/page/format/wayText'
import type { Profile } from '@/rules/activity/line/profile'
import type { GraphBar } from './wayBars'

export const HEIGHT = 112

export const EDGE = 8

const LEAST_HILL_M = 25

const MOST_POINTS = 240

interface Gone {
  metres: number
  seconds: number
  profile: Profile
  levels: Levels
  t: T
  way: WayText
}

export interface GraphLine {
  xs: number[]
  hill?: Hill
  bars?: GraphBar[]
  say: (i: number) => string
  sayAll: string
}

export interface Hill {
  values: number[]
  least: number
  fromZero: boolean
  ends: [number, number]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function speedAlong({ metres, seconds, profile, levels, t, way }: Gone): GraphLine {
  const { along: xs, speeds: values } = profile
  const speed = (kmh: number): string => `${way.speed(kmh)} ${way.speedUnit}`
  return {
    xs,
    hill: { values, least: 0, fromZero: true, ends: levels.ends },
    say: (i) => speed(values[i] ?? 0),
    sayAll: t('act.graph.mean', { what: speed(seconds ? (metres / seconds) * KMH : 0) }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function heightAlong({ profile, levels, t, way }: Omit<Gone, 'metres' | 'seconds'>): GraphLine {
  const { along: xs, heights } = profile
  const values = heights ?? []
  const [lowest, highest] = [way.height(Math.min(...values)), way.height(Math.max(...values))]
  return {
    xs,
    hill: { values, least: LEAST_HILL_M, fromZero: false, ends: levels.ends },
    say: (i) => way.height(values[i] ?? 0),
    sayAll: lowest === highest ? lowest : t('act.graph.from', { from: lowest, to: highest }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawnPlaces(count: number): number[] {
  if (count <= MOST_POINTS) return Array.from({ length: count }, (_, i) => i)
  return Array.from({ length: MOST_POINTS }, (_, i) => Math.round((i * (count - 1)) / (MOST_POINTS - 1)))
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
