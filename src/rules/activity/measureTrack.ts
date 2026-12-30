import { STRETCH_M, TRACK } from '@/config/activity'
import type { Stretch, Track } from '@/domain/activity'
import { tenths } from '@/domain/numbers'
import { metresAlong } from './distance'

export interface TrackFigures {
  metres: number
  /** without breaks and standing still */
  seconds: number
  /** null when the phone never knew the height */
  climb: number | null
  /** all of it, a piece after the other: what it took follows from the speed and the slope of each */
  stretches: Stretch[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function measureTrack(track: Track): TrackFigures {
  const along = metresAlong(track)
  const moving = movingSeconds(track, along)
  const heights = evenHeights(track, along)
  return {
    metres: along.at(-1) ?? 0,
    seconds: moving.at(-1) ?? 0,
    climb: heights && climbOf(heights, track.air ? TRACK.climbBand : TRACK.climbBandSatellite),
    stretches: stretchesOf(track, along, moving),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// At each place, how long somebody had moved. A step that took long was mostly standing still, unless it is so far that
// the signal was lost on the way.
export function movingSeconds({ t, after, moved }: Pick<Track, 't' | 'after' | 'moved'>, along: number[]): number[] {
  const breaks = new Set(after)
  const said = new Set(moved)
  const slowest = TRACK.leastStep / TRACK.standsAfter
  const moving: number[] = []
  for (const [i, now] of t.entries()) {
    const took = now - (t[i - 1] ?? now)
    const metres = (along[i] ?? 0) - (along[i - 1] ?? 0)
    const walked = said.has(i) || metres >= slowest * took ? took : Math.min(took, TRACK.standsAfter)
    moving.push((moving[i - 1] ?? 0) + (breaks.has(i) ? 0 : walked))
  }
  return moving
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The mean of the heights some metres before and after; a gap takes the height of what is around it. Null without any.
export function evenHeights({ h, air }: Pick<Track, 'h' | 'air'>, along: number[]): number[] | null {
  const known = h.flatMap((height, i) => (height === null ? [] : [{ height, at: along[i] ?? 0 }]))
  const [first] = known
  if (!first) return null
  const over = air ? TRACK.heightOver : TRACK.heightOverSatellite
  let from = 0
  let to = 0
  let total = 0
  let last = first.height
  return along.map((at) => {
    for (; to < known.length && (known[to]?.at ?? 0) <= at + over; to++) total += known[to]?.height ?? 0
    for (; from < to && (known[from]?.at ?? 0) < at - over; from++) total -= known[from]?.height ?? 0
    if (to > from) last = total / (to - from)
    return last
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// All that goes up. A rise counts once it is higher than the band, and then from its foot to its top, which is where the
// height falls by as much again.
function climbOf(heights: number[], band: number): number {
  let up = 0
  let low = heights[0] ?? 0
  let top = low
  for (const height of heights) {
    const isRise = top - low >= band
    if (isRise && top - height >= band) {
      up += top - low
      low = top = height
    } else if (!isRise && height < low) {
      low = top = height
    } else {
      top = Math.max(top, height)
    }
  }
  return top - low >= band ? up + top - low : up
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A break ends one, because nothing was gone over it, however much higher its other side is.
function stretchesOf(track: Track, along: number[], moving: number[]): Stretch[] {
  const heights = pieceHeights(track, along)
  const breaks = new Set(track.after)
  const stretches: Stretch[] = []
  let from = 0
  for (const [i, at] of along.entries()) {
    const metres = at - (along[from] ?? 0)
    if (metres < STRETCH_M && i < along.length - 1 && !breaks.has(i + 1)) continue
    // the rest at an end is too short for a slope of its own
    const rise = metres >= STRETCH_M / 2 ? (heights[i] ?? 0) - (heights[from] ?? 0) : 0
    if (metres > 0) stretches.push([tenths(metres), tenths((moving[i] ?? 0) - (moving[from] ?? 0)), tenths(rise)])
    from = breaks.has(i + 1) ? i + 1 : i
  }
  return stretches
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Evened out between two breaks, and never over one.
function pieceHeights({ h, air, after }: Track, along: number[]): number[] {
  return [0, ...after].flatMap((start, piece) => {
    const metres = along.slice(start, after[piece])
    return evenHeights({ h: h.slice(start, after[piece]), air }, metres) ?? metres.map(() => 0)
  })
}
