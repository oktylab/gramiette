import { STRETCH_M, TRACK } from '@/config/activity'
import type { Stretch, Track } from '@/domain/activity'
import { tenths } from '@/domain/numbers'
import { metresAlong } from './distance'

const SAME_M = 0.1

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
  return {
    metres: along.at(-1) ?? 0,
    seconds: moving.at(-1) ?? 0,
    climb: climbOf(track),
    stretches: stretchesOf(track, along, moving),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// At each place, how long somebody had moved. A stop begins and ends in the same place and takes none of it. Another step that
// took long was mostly standing still, unless it is so far that the signal was lost on the way.
export function movingSeconds({ t, after, moved }: Pick<Track, 't' | 'after' | 'moved'>, along: number[]): number[] {
  const breaks = new Set(after)
  const said = new Set(moved)
  const slowest = TRACK.leastStep / TRACK.standsAfter
  const moving: number[] = []
  for (const [i, now] of t.entries()) {
    const took = now - (t[i - 1] ?? now)
    const metres = (along[i] ?? 0) - (along[i - 1] ?? 0)
    const isStop = breaks.has(i) || (metres < SAME_M && !said.has(i))
    const walked = said.has(i) || metres >= slowest * took ? took : Math.min(took, TRACK.standsAfter)
    moving.push((moving[i - 1] ?? 0) + (isStop ? 0 : walked))
  }
  return moving
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// All that goes up, null without a height. Nothing was gone over a break, however much higher its other side is.
function climbOf({ h, after }: Track): number | null {
  if (h.every((height) => height === null)) return null
  return [0, ...after].reduce((sum, from, piece) => sum + riseOf(h.slice(from, after[piece])), 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A rise counts once it is higher than the band, and then from its foot to its top, which is where the height falls by as
// much again.
function riseOf(piece: (number | null)[]): number {
  const { climbBand: band } = TRACK
  const [first = 0, ...heights] = piece.filter((height) => height !== null)
  let up = 0
  let [low, top] = [first, first]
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
  const breaks = new Set(track.after)
  const stretches: Stretch[] = []
  let from = 0
  for (const [i, at] of along.entries()) {
    const metres = at - (along[from] ?? 0)
    if (metres < STRETCH_M && i < along.length - 1 && !breaks.has(i + 1)) continue
    // the rest at an end is too short for a slope of its own
    const rise = metres >= STRETCH_M / 2 ? (track.h[i] ?? 0) - (track.h[from] ?? 0) : 0
    if (metres > 0) stretches.push([tenths(metres), tenths((moving[i] ?? 0) - (moving[from] ?? 0)), tenths(rise)])
    from = breaks.has(i + 1) ? i + 1 : i
  }
  return stretches
}
