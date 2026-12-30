import { KIND_BY_SPEED } from '@/config/activity'
import type { ActivityKind, Track } from '@/domain/activity'
import { median } from '@/domain/numbers'
import { metresAlong } from './distance'
import { movingSeconds } from './measureTrack'

const KMH = 3.6

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What somebody does, from their speed in every minute they moved: the middle one counts, so that neither a red light nor a
// sprint changes it. The minutes in which they were driven do not. Null until they have moved for a minute.
export function kindOf(track: Track): ActivityKind | null {
  const speeds = minuteSpeeds(track)
  if (!speeds.length) return null
  const own = speeds.filter((kmh) => kmh < KIND_BY_SPEED.drivenFrom)
  return kindAt(own.length ? median(own) : 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function kindAt(kmh: number): ActivityKind {
  if (kmh >= KIND_BY_SPEED.ridesFrom) return 'cycle'
  return kmh >= KIND_BY_SPEED.runsFrom ? 'run' : 'walk'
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
    if (took < KIND_BY_SPEED.over) continue
    speeds.push((((along[i] ?? 0) - (along[from] ?? 0)) / took) * KMH)
    from = i
  }
  return speeds
}
