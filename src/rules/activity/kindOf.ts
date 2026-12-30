import { BY_SPEED, FASTEST_KMH } from '@/config/activity'
import type { ActivityKind, Track } from '@/domain/activity'
import { median } from '@/domain/numbers'
import { metresAlong } from './distance'
import { movingSeconds } from './measureTrack'

const KMH = 3.6

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What somebody does, from their speed in every minute they moved. The middle one counts, so that neither a red light nor a
// sprint changes it, but for a rider who took most of the time to get up a hill. Null until they have moved for a minute.
export function kindOf(track: Track): ActivityKind | null {
  const speeds = ownSpeeds(track)
  if (!speeds) return null
  const usual = speeds.length ? median(speeds) : 0
  return usual >= BY_SPEED.walksBelow && quickestOf(speeds) >= BY_SPEED.outruns ? 'bike' : kindAt(usual)
}

export const kindAt = (kmh: number): ActivityKind => (kmh >= BY_SPEED.ridesFrom ? 'bike' : 'foot')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The fastest step that is believed of somebody on foot, in km/h: a jump of the signal shows sooner on a slow way.
export function fastestOnFoot(track: Track): number {
  return quickestOf(ownSpeeds(track) ?? []) >= BY_SPEED.walksBelow ? FASTEST_KMH.foot : FASTEST_KMH.slow
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How fast somebody got for a good while. A single minute may be a jump of the signal.
function quickestOf(speeds: number[]): number {
  const sorted = speeds.toSorted((one, next) => one - next)
  return sorted[Math.floor((sorted.length - 1) * (1 - BY_SPEED.quickest))] ?? 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Without the minutes in which they were driven. Null until they have moved for a minute.
function ownSpeeds(track: Track): number[] | null {
  const speeds = minuteSpeeds(track)
  return speeds.length ? speeds.filter((kmh) => kmh < BY_SPEED.drivenFrom) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function minuteSpeeds(track: Track): number[] {
  const along = metresAlong(track)
  const moved = movingSeconds(track, along)
  const speeds: number[] = []
  let from = 0
  for (const [i, seconds] of moved.entries()) {
    const took = seconds - (moved[from] ?? 0)
    if (took < BY_SPEED.over) continue
    speeds.push((((along[i] ?? 0) - (along[from] ?? 0)) / took) * KMH)
    from = i
  }
  return speeds
}
