import type { Track } from '@/domain/activity'
import { metresAlong } from './distance'
import { movingSeconds } from './measureTrack'

const KM = 1000
// Of a last piece that is worth a row.
const LEAST_REST = 100

export interface Kilometre {
  /** places of the line, both included */
  from: number
  to: number
  /** `long`, and less for what is left at the end */
  metres: number
  secondsPerKm: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Each full kilometre, or mile, and what is left. Where one ends between two places, the time is shared out between them.
export function kilometres(track: Pick<Track, 't' | 'lat' | 'lon' | 'after'>, long = KM): Kilometre[] {
  const along = metresAlong(track)
  const moving = movingSeconds(track, along)
  const total = along.at(-1) ?? 0
  const kms: Kilometre[] = []
  let from = 0
  let since = 0
  for (const [i, at] of along.entries()) {
    while (at >= (kms.length + 1) * long) {
      const end = secondsAt((kms.length + 1) * long, i, along, moving)
      kms.push({ from, to: i, metres: long, secondsPerKm: ((end - since) / long) * KM })
      from = i
      since = end
    }
  }
  const rest = total - kms.length * long
  if (rest < LEAST_REST) return kms
  const seconds = (moving.at(-1) ?? 0) - since
  return [...kms, { from, to: along.length - 1, metres: rest, secondsPerKm: (seconds / rest) * KM }]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function secondsAt(metres: number, i: number, along: number[], moving: number[]): number {
  const [before = 0, after = 0] = [along[i - 1], along[i]]
  const [then = 0, now = 0] = [moving[i - 1], moving[i]]
  return after === before ? now : then + ((metres - before) / (after - before)) * (now - then)
}
