import { profileOf } from '@/rules/activity/profile'
import { clamp } from '@/domain/numbers'
import type { ShownWay } from '@/features/activity/map/way/shownWay'

export interface Levels {
  levels: ReadonlyMap<number, number>
  /** km/h or metres above the sea at the faintest and at the fullest ink */
  low: number
  high: number
  /** the values that have the first and the last ink */
  ends: [number, number]
}

// Ground that is flatter than this stays one ink, and so does somebody who always goes the same.
const LEAST = { height: 25, speed: 3 }
// One place in twenty at either end does not stretch the scale for all others.
const OUTSIDE = 0.05

// How fast or how high each place is, between the lowest and the highest of this way. Null where the phone never knew the height.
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
