import type { Correction, Fixes, Stretch, Track } from '@/shared/schemas/activity/activityTrack'
import { ACTIVITY_LIMITS, ADDED } from '@/shared/config/activity/activity'
import type { WayKind } from '@/shared/enums/activity'
import { tenths } from '@/shared/utils/numbers'
import { measureTrack } from '@/shared/calculations/activity/line/measureTrack'
import { outlineOfTrack } from '@/shared/calculations/activity/line/outline'
import { endsOf, saidOf } from '@/shared/calculations/activity/way/said'
import { momentsOf, type ActivityWay, activityWay } from '@/shared/calculations/activity/way/way'
import { shifted, withRoom } from '@/shared/calculations/activity/way/withRoom'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Times {
  startedAt: Date
  finishedAt: Date
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Come extends Times {
  kind: WayKind | null
  startMoved: number
  endMoved: number
  seconds: number
  distanceM: number
  climbM: number | null
  outline: [number, number][]
  stretches: Stretch[]
  track: Track
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function cameTo(fixes: Fixes, corrections: Correction[], recorded: Times): Come | null {
  const said = shifted(corrections, ADDED.places)
  const places = withRoom(fixes, said)
  const way = activityWay(places, said)
  if (!way.track) return null
  const [startedAt, finishedAt] = [recorded.startedAt.getTime(), recorded.finishedAt.getTime()]
  const finish = (finishedAt - startedAt) / 1000
  const { start, end } = movedBy(places, way, { corrections: said, finish })
  const track = start ? { ...way.track, t: way.track.t.map((t) => tenths(t - start)) } : way.track
  if ((track.t.at(-1) ?? 0) > ACTIVITY_LIMITS.seconds) return null
  const { metres, seconds, climb, stretches } = measureTrack(track)
  return {
    kind: way.kind,
    startedAt: new Date(startedAt + start * 1000),
    finishedAt: new Date(finishedAt + end * 1000),
    startMoved: start,
    endMoved: end,
    seconds: Math.round(seconds),
    distanceM: metres,
    climbM: climb,
    outline: outlineOfTrack(track),
    stretches,
    track,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function movedBy(
  fixes: Fixes,
  { track }: Pick<ActivityWay, 'track'>,
  { corrections, finish }: { corrections: Correction[]; finish: number },
): { start: number; end: number } {
  if (!track || !corrections.length) return { start: 0, end: 0 }
  const { t, room = 0 } = fixes
  const said = saidOf(fixes, corrections)
  const moments = momentsOf(fixes, corrections)
  const [first, last] = endsOf(fixes, said)
  const [own, ownLast] = [room, t.length - room - 1]
  const byClock = (i: number): number => (moments[i] ?? 0) - (t[i] ?? 0)
  const startOf = (): number => {
    if (first < own) return moments[first] ?? 0
    return said.is[own] === 'break' ? (track.t[0] ?? 0) : byClock(own)
  }
  const endOf = (): number => {
    if (last > ownLast) return (moments[last] ?? 0) - finish
    return said.is[ownLast] === 'break' ? (track.t.at(-1) ?? 0) - finish : byClock(ownLast)
  }
  return { start: Math.floor(startOf()), end: Math.round(endOf()) }
}
