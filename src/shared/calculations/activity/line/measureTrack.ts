import type { Stretch, Track } from '@/shared/schemas/activity/activityTrack'
import { TRACK } from '@/shared/config/activity/activity'
import { tenths } from '@/shared/utils/numbers'
import { metresAlong } from './line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface TrackFigures {
  metres: number
  seconds: number
  climb: number | null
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
export function movingSeconds({ t, after, moved }: Pick<Track, 't' | 'after' | 'moved'>, along: number[]): number[] {
  const breaks = new Set(after)
  const said = new Set(moved)
  const slowest = TRACK.leastStep / TRACK.standsAfter
  const moving: number[] = []
  for (const [i, now] of t.entries()) {
    const took = now - (t[i - 1] ?? now)
    const metres = (along[i] ?? 0) - (along[i - 1] ?? 0)
    const isStop = breaks.has(i) || (metres < TRACK.sameM && !said.has(i))
    const walked = said.has(i) || metres >= slowest * took ? took : Math.min(took, TRACK.standsAfter)
    moving.push((moving[i - 1] ?? 0) + (isStop ? 0 : walked))
  }
  return moving
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function climbOf({ h, after }: Track): number | null {
  if (h.every((height) => height === null)) return null
  return [0, ...after].reduce((sum, from, piece) => sum + riseOf(h.slice(from, after[piece])), 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function stretchesOf(track: Track, along: number[], moving: number[]): Stretch[] {
  const breaks = new Set(track.after)
  const stretches: Stretch[] = []
  let from = 0
  for (const [i, at] of along.entries()) {
    const metres = at - (along[from] ?? 0)
    if (metres < TRACK.stretchM && i < along.length - 1 && !breaks.has(i + 1)) continue
    const rise = metres >= TRACK.stretchM / 2 ? (track.h[i] ?? 0) - (track.h[from] ?? 0) : 0
    if (metres > 0) stretches.push([tenths(metres), tenths((moving[i] ?? 0) - (moving[from] ?? 0)), tenths(rise)])
    from = breaks.has(i + 1) ? i + 1 : i
  }
  return stretches
}
