import type { Track } from '@/domain/activity'
import { metresAlong } from './distance'
import { movingSeconds } from './measureTrack'

// Places to each side over which the speed is evened out: from one to the next it is mostly the noise of the signal.
const EVEN_PLACES = 4

export interface Profile {
  /** metres gone at each place */
  along: number[]
  /** null when the phone never knew the height */
  heights: number[] | null
  /** km/h */
  speeds: number[]
}

// What a graph along the way shows.
export function profileOf(track: Track): Profile {
  const along = metresAlong(track)
  const moving = movingSeconds(track, along)
  const last = along.length - 1
  const speeds = along.map((_, i) => {
    const [from, to] = [Math.max(0, i - EVEN_PLACES), Math.min(last, i + EVEN_PLACES)]
    const took = (moving[to] ?? 0) - (moving[from] ?? 0)
    return took > 0 ? (((along[to] ?? 0) - (along[from] ?? 0)) / took) * 3.6 : 0
  })
  return {
    along,
    heights: track.h.some((height) => height !== null) ? track.h.map((height) => height ?? 0) : null,
    speeds,
  }
}
