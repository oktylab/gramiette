import { KMH } from '@/domain/units'
import type { Track } from '@/domain/activity'
import { metresAlong } from './line'
import { movingSeconds } from './measureTrack'

const EVEN_PLACES = 4

export interface Profile {
  along: number[]
  heights: number[] | null
  speeds: number[]
}

export function profileOf(track: Track): Profile {
  const along = metresAlong(track)
  const moving = movingSeconds(track, along)
  const last = along.length - 1
  const speeds = along.map((_, i) => {
    const [from, to] = [Math.max(0, i - EVEN_PLACES), Math.min(last, i + EVEN_PLACES)]
    const took = (moving[to] ?? 0) - (moving[from] ?? 0)
    return took > 0 ? (((along[to] ?? 0) - (along[from] ?? 0)) / took) * KMH : 0
  })
  return {
    along,
    heights: track.h.some((height) => height !== null) ? track.h.map((height) => height ?? 0) : null,
    speeds,
  }
}
