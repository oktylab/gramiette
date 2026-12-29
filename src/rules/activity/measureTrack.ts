import { SLOPES, TRACK } from '@/config/activity'
import type { Track } from '@/domain/activity'
import { clamp, sum } from '@/domain/numbers'
import { metresAlong } from './distance'

// Slopes are taken over so many metres, because over one step the noise of the height is steeper than the hill.
const SLOPE_OVER = 100

export interface TrackFigures {
  metres: number
  /** without breaks and standing still */
  seconds: number
  /** null when the phone never knew the height */
  climb: number | null
  /** metres on each slope, from the steepest down to the steepest up */
  bySlope: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function measureTrack(track: Track): TrackFigures {
  const along = metresAlong(track)
  const heights = evenHeights(track, along)
  return {
    metres: along.at(-1) ?? 0,
    seconds: movingSeconds(track, along).at(-1) ?? 0,
    climb: heights && climbOf(heights, track.air ? TRACK.climbBand : TRACK.climbBandSatellite),
    bySlope: bySlope(along, heights),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// At each place, how long somebody had moved. A step that took long was mostly standing still, unless it is so far that
// the signal was lost on the way.
export function movingSeconds({ t, after }: Pick<Track, 't' | 'after'>, along: number[]): number[] {
  const breaks = new Set(after)
  const slowest = TRACK.leastStep / TRACK.standsAfter
  const moving: number[] = []
  for (const [i, now] of t.entries()) {
    const took = now - (t[i - 1] ?? now)
    const metres = (along[i] ?? 0) - (along[i - 1] ?? 0)
    const walked = metres >= slowest * took ? took : Math.min(took, TRACK.standsAfter)
    moving.push((moving[i - 1] ?? 0) + (breaks.has(i) ? 0 : walked))
  }
  return moving
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The mean of the heights some metres before and after; a gap takes the height of what is around it. Null without any.
export function evenHeights({ h }: Pick<Track, 'h'>, along: number[]): number[] | null {
  const known = h.flatMap((height, i) => (height === null ? [] : [{ height, at: along[i] ?? 0 }]))
  const [first] = known
  if (!first) return null
  let from = 0
  let to = 0
  let total = 0
  let last = first.height
  return along.map((at) => {
    for (; to < known.length && (known[to]?.at ?? 0) <= at + TRACK.heightOver; to++) total += known[to]?.height ?? 0
    for (; from < to && (known[from]?.at ?? 0) < at - TRACK.heightOver; from++) total -= known[from]?.height ?? 0
    if (to > from) last = total / (to - from)
    return last
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// All that goes up. A rise counts once it is higher than the band, and then in full.
export function climbOf(heights: number[], band: number): number {
  let up = 0
  let low = heights[0] ?? 0
  for (const height of heights) {
    low = Math.min(low, height)
    if (height - low < band) continue
    up += height - low
    low = height
  }
  return up
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bySlope(along: number[], heights: number[] | null): number[] {
  const flat = SLOPES.most / SLOPES.step
  const metres = Array.from({ length: 2 * flat + 1 }, () => 0)
  let from = 0
  for (const [i, at] of along.entries()) {
    const gone = at - (along[from] ?? 0)
    const isLast = i === along.length - 1
    if (gone < SLOPE_OVER && !isLast) continue
    const rise = heights ? (heights[i] ?? 0) - (heights[from] ?? 0) : 0
    // the rest at the end is too short for a slope of its own
    const percent = gone < SLOPE_OVER / 2 ? 0 : (rise / gone) * 100
    const place = clamp(Math.round(percent / SLOPES.step), -flat, flat) + flat
    metres[place] = (metres[place] ?? 0) + gone
    from = i
  }
  return sum(metres) > 0 ? metres.map(Math.round) : []
}
