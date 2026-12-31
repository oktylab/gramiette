import type { Correction, Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import { FASTEST_KMH } from '@/shared/config/activity/activity'
import type { WayKind } from '@/shared/enums/activity'
import { tenths } from '@/shared/utils/numbers'
import { KMH } from '@/shared/config/system/units'
import { fastestOnFoot, kindOfTrack } from '@/shared/calculations/activity/line/kind'
import type { HeldLine } from '@/shared/calculations/activity/smooth/HeldLine'
import { type TrackReading, readPlaces } from './track'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityWay extends Omit<TrackReading, 'track' | 'fastest'> {
  kind: WayKind | null
  track: Track | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function momentsOf({ t }: Pick<Fixes, 't'>, corrections: Correction[]): number[] {
  let moments = t
  for (const correction of corrections) {
    if (correction.is !== 'took') continue
    const { from, to, seconds, moves } = correction
    const [began = 0, ended = 0] = [moments[from], moments[to]]
    const times = ended > began ? seconds / (ended - began) : 1
    const by = seconds - (ended - began) * times
    const [start, rest] = moves === 'after' ? [began, began + seconds - ended] : [ended - seconds, 0]
    moments = moments.map((moment, i) => {
      if (i < from) return moment + start - began
      if (i > to) return moment + rest
      return start + (moment - began) * times + (by * (i - from)) / Math.max(1, to - from)
    })
  }
  return moments
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function onClock(seconds: number[], from: number[], to: number[]): number[] {
  if (from === to) return seconds
  let next = 1
  return seconds.map((second) => {
    while (next < from.length - 1 && (from[next] ?? 0) < second) next++
    const [a = 0, b = 0, x = 0, y = 0] = [from[next - 1], from[next], to[next - 1], to[next]]
    const share = b > a ? Math.max(0, (second - a) / (b - a)) : 1
    return tenths(x + share * (y - x))
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityWay(fixes: Fixes, corrections: Correction[] = [], held: HeldLine | null = null): ActivityWay {
  const widest = readPlaces(fixes, FASTEST_KMH.bike, corrections, held)
  const kind = kindOfTrack(widest.track)
  const onFoot = fastestOnFoot(widest.track)
  const isRead = kind === 'bike' || (!widest.jumps.length && widest.fastest * KMH <= onFoot)
  const { track, at, jumps, isStanding } = isRead ? widest : readPlaces(fixes, onFoot, corrections, held)
  held?.keep(fixes.t.at(-1) ?? 0)
  if (track.t.length < 2) return { kind, track: null, at, jumps, isStanding }
  return {
    kind,
    track: { ...track, t: onClock(track.t, fixes.t, momentsOf(fixes, corrections)) },
    at,
    jumps,
    isStanding,
  }
}
