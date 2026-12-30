import { SECOND_MS } from '@/domain/days'
import { clamp } from '@/domain/numbers'
import type { ShownWay } from '@/map/mapView'
import { clockText } from '@/page/format/clockText'
import type { Fmt } from '@/page/format/makeFormat'
import { profileOf } from '@/rules/activity/line/profile'
import type { Scale } from './LineScale'

const LEAST = { height: 25, speed: 3 }

const OUTSIDE = 0.05

export interface Levels {
  levels: ReadonlyMap<number, number>
  low: number
  high: number
  ends: [number, number]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function levelsOf({ track, at }: ShownWay, shows: 'speed' | 'height'): Levels | null {
  const profile = profileOf(track)
  const values = shows === 'speed' ? profile.speeds : profile.heights
  if (!values?.length) return null
  const sorted = [...values].sort((one, other) => one - other)
  const [first, last] = shows === 'speed' ? [OUTSIDE, 1 - OUTSIDE] : [0, 1]
  const valueAt = (share: number): number => sorted[Math.round(share * (sorted.length - 1))] ?? 0
  const [low, high] = [valueAt(first), valueAt(last)]
  const middle = (low + high) / 2
  const wide = Math.max(high - low, LEAST[shows])
  const levels = new Map(at.map((id, i) => [id, clamp(0.5 + ((values[i] ?? 0) - middle) / wide, 0, 1)]))
  return { levels, low, high: sorted.at(-1) ?? high, ends: [middle - wide / 2, middle + wide / 2] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function timesOf({ track }: ShownWay, began: number, fmt: Fmt): Scale {
  const timeAt = (seconds: number): string => fmt.time(new Date(began + seconds * SECOND_MS))
  const [first = 0, last = 0] = [track.t[0], track.t.at(-1)]
  const [start, finish] = [timeAt(first), timeAt(last)]
  const [low, high] = start === finish ? [clockText(0), clockText(last - first)] : [start, finish]
  return { low, high, from: 0, to: 1 }
}
