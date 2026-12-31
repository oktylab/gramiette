import type { Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import { LIVE, TRACK } from '@/shared/config/activity/activity'
import type { ActivityKind } from '@/shared/enums/activity'
import { mean } from '@/shared/utils/numbers'
import { KMH } from '@/shared/config/system/units'
import { kindAt, kindOfTrack } from '@/shared/calculations/activity/line/kind'
import { alongAt, metresAlong, metresBetween } from '@/shared/calculations/activity/line/line'
import { measureTrack, type TrackFigures } from '@/shared/calculations/activity/line/measureTrack'
import { surePlaces } from '@/shared/calculations/activity/way/track'
import type { ActivityWay } from '@/shared/calculations/activity/way/way'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ActivityMotion = 'finding' | 'unsure' | 'lost' | 'still' | ActivityKind

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityBar {
  is: 'gone' | 'unsure' | 'still' | 'none'
  kmh: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityLive extends TrackFigures {
  motion: ActivityMotion
  kmh: number
  unsureM: number
  acc: number | null
  bars: ActivityBar[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityLiveWay(
  fixes: Fixes,
  { track, isStanding }: Pick<ActivityWay, 'track' | 'isStanding'>,
  now: number,
  isPaused: boolean,
): ActivityLive {
  const isSure = surePlaces(fixes)
  const counted: TrackFigures = track ? measureTrack(track) : { metres: 0, seconds: 0, climb: null, stretches: [] }
  const lastStep = track?.t.at(-1) ?? fixes.t[isSure.indexOf(true)] ?? now
  const since = isPaused ? 0 : Math.max(0, now - lastStep)
  const kmh = speedNow(fixes)
  const motion = motionOf({ fixes, track, isSure, isStanding, now, kmh })
  const isStill = motion === 'still'
  return {
    ...counted,
    seconds: counted.seconds + (isStill || motion === 'finding' ? 0 : Math.min(since, TRACK.standsAfter)),
    motion,
    kmh: isStill ? 0 : kmh,
    unsureM: sinceLast(fixes, track, isSure),
    acc: fixes.acc.at(-1) ?? null,
    bars: barsOf(fixes, track, now),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Seen {
  fixes: Fixes
  track: Track | null
  isSure: boolean[]
  isStanding: boolean
  now: number
  kmh: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function motionOf({ fixes, track, isSure, isStanding, now, kmh }: Seen): ActivityMotion {
  const last = fixes.t.at(-1)
  const known = isSure.slice(fixes.after.at(-1) ?? 0)
  if (last === undefined) return 'finding'
  if (now - last > LIVE.lostAfter) return 'lost'
  if (!known.at(-1)) return known.includes(true) ? 'unsure' : 'finding'
  if (isStanding) return 'still'
  return (track && kindOfTrack(lately(track, now - LIVE.kindOver))) ?? kindAt(kmh)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lately(track: Track, from: number): Track {
  const first = Math.max(
    0,
    track.t.findIndex((t) => t >= from),
  )
  const { t, lat, lon, h, after, air } = track
  return {
    v: 1,
    air,
    t: t.slice(first),
    lat: lat.slice(first),
    lon: lon.slice(first),
    h: h.slice(first),
    after: after.flatMap((i) => (i > first ? [i - first] : [])),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function speedNow(fixes: Fixes, until = fixes.t.length): number {
  const start = fixes.after.findLast((i) => i < until) ?? 0
  const felt = fixes.speed.slice(Math.max(start, until - LIVE.speedOver), until).filter((speed) => speed !== null)
  if (felt.length) return mean(felt) * KMH
  const half = Math.min(LIVE.placesOver, Math.floor((until - start) / 2))
  if (!half) return 0
  const [before, later] = [middleOf(fixes, until - 2 * half, until - half), middleOf(fixes, until - half, until)]
  return (metresBetween(before, later) / Math.max(1, later.t - before.t)) * KMH
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sinceLast(fixes: Fixes, track: Track | null, isSure: boolean[]): number {
  if (isSure.at(-1)) return 0
  const last = fixes.t.length - 1
  const first = isSure.indexOf(true)
  const [lat, lon] = track ? [track.lat.at(-1), track.lon.at(-1)] : [fixes.lat[first], fixes.lon[first]]
  if (lat === undefined || lon === undefined) return 0
  return metresBetween({ lat, lon }, { lat: fixes.lat[last] ?? lat, lon: fixes.lon[last] ?? lon })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const middleOf = ({ t, lat, lon }: Fixes, from: number, to: number): { t: number; lat: number; lon: number } => ({
  t: mean(t.slice(from, to)),
  lat: mean(lat.slice(from, to)),
  lon: mean(lon.slice(from, to)),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function barsOf(fixes: Fixes, track: Track | null, now: number): ActivityBar[] {
  const { bars, barSeconds, barStill } = LIVE
  const newest = Math.floor(now / barSeconds)
  const along = track ? metresAlong(track) : []
  const counted = track?.t.at(-1) ?? -1
  return Array.from({ length: bars }, (_, i): ActivityBar => {
    const from = (newest - bars + 1 + i) * barSeconds
    const to = Math.min(from + barSeconds, now)
    const until = fixes.t.findLastIndex((t) => t < to) + 1
    if (!until || (fixes.t[until - 1] ?? -1) < from) return { is: 'none', kmh: 0 }
    const isCounted = track !== null && to <= counted
    const kmh = isCounted
      ? ((alongAt(track.t, along, to) - alongAt(track.t, along, from)) / barSeconds) * KMH
      : speedNow(fixes, until)
    if (kmh < barStill) return { is: 'still', kmh: 0 }
    return { is: isCounted ? 'gone' : 'unsure', kmh }
  })
}
