import { ACTIVITY_LIMITS, ADDED } from '@/config/activity'
import type { ActivityKind, Correction, Fixes, Stretch, Track } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'
import { tenths } from '@/domain/numbers'
import { measureTrack } from './measureTrack'
import { movedBy } from './movedBy'
import { outline } from './outline'
import { wayOf } from './wayOf'
import { shifted, withRoom } from './withRoom'

export interface Times {
  startedAt: Date
  finishedAt: Date
}

interface Come extends Times {
  /** null while it cannot be told yet */
  kind: ActivityKind | null
  /** by how many seconds the person moved the start and the end */
  startMoved: number
  endMoved: number
  seconds: number
  distanceM: number
  climbM: number | null
  outline: [number, number][]
  stretches: Stretch[]
  track: Track
}

// All that follows from what the phone said, with what the person said over it. `recorded`: when it began and ended by the
// clock of the phone. Null when nothing of the way is left, nobody moved, or it would take longer than any.
export function cameTo(fixes: Fixes, corrections: Correction[], recorded: Times): Come | null {
  const said = shifted(corrections, ADDED.places)
  const places = withRoom(fixes, said)
  const way = wayOf(places, said)
  if (!way.track) return null
  const [startedAt, finishedAt] = [recorded.startedAt.getTime(), recorded.finishedAt.getTime()]
  const finish = (finishedAt - startedAt) / SECOND_MS
  const { start, end } = movedBy(places, way, { corrections: said, finish })
  const track = start ? { ...way.track, t: way.track.t.map((t) => tenths(t - start)) } : way.track
  if ((track.t.at(-1) ?? 0) > ACTIVITY_LIMITS.seconds) return null
  const { metres, seconds, climb, stretches } = measureTrack(track)
  return {
    kind: way.kind,
    startedAt: new Date(startedAt + start * SECOND_MS),
    finishedAt: new Date(finishedAt + end * SECOND_MS),
    startMoved: start,
    endMoved: end,
    seconds: Math.round(seconds),
    distanceM: metres,
    climbM: climb,
    outline: outline(track),
    stretches,
    track,
  }
}
