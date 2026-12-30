import type { Bar } from '@/rules/activity/liveWay'

export interface GraphBar extends Pick<Bar, 'is' | 'kmh'> {
  /** how much of the way was behind somebody, from 0 to 1 */
  share: number
}

// One thing that can be looked at in a saved activity, and what it says at each place.
export interface GraphLine {
  /** where each place of the way stands, in metres or in seconds */
  xs: number[]
  /** a hill, as high as what was measured at each place */
  hill?: Hill
  /** or the strip it had while it was recorded */
  bars?: GraphBar[]
  say: (i: number) => string
  /** while no place is chosen */
  sayAll: string
}

export interface Hill {
  values: number[]
  /** the lowest and the highest value are drawn as if they were at least this far apart */
  least: number
  /** the ground is 0, and not the lowest value */
  fromZero: boolean
  /** the values with the first and the last ink of the line on the map */
  ends: [number, number]
}

// More points than px are drawn for nobody.
const MOST_POINTS = 240

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The places of a long line that are drawn, the first and the last with them.
export function drawnPlaces(count: number): number[] {
  if (count <= MOST_POINTS) return Array.from({ length: count }, (_, i) => i)
  return Array.from({ length: MOST_POINTS }, (_, i) => Math.round((i * (count - 1)) / (MOST_POINTS - 1)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The place of the value nearest to a point of the graph.
export function nearestTo(xs: number[], x: number): number {
  let [low, high] = [0, xs.length - 1]
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2)
    if ((xs[middle] ?? 0) <= x) low = middle
    else high = middle
  }
  return x - (xs[low] ?? 0) <= (xs[high] ?? 0) - x ? low : high
}
