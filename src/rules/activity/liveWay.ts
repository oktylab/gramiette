import { LIVE, TRACK } from '@/config/activity'
import type { ActivityKind, Fixes, Track } from '@/domain/activity'
import { mean } from '@/domain/numbers'
import { metresAlong, metresBetween } from './distance'
import { kindAt, kindOf } from './kindOf'
import { measureTrack, type TrackFigures } from './measureTrack'
import { surePlaces } from './trackOf'
import type { Way } from './wayOf'

// What goes on in this second: nothing is known yet, the places are too vague to count, none comes, or what somebody does.
export type Motion = 'finding' | 'unsure' | 'lost' | 'still' | ActivityKind

export interface Bar {
  /** what was gone in it: counted, not sure yet, none, or not looked at */
  is: 'gone' | 'unsure' | 'still' | 'none'
  kmh: number
}

export interface Live extends TrackFigures {
  motion: Motion
  /** now */
  kmh: number
  /** metres from the last place that counts to the newest one: the end of the line on the map. Not in `metres` */
  unsureM: number
  /** metres the newest place may be off */
  acc: number | null
  bars: Bar[]
}

const KMH = 3.6
const NOTHING: TrackFigures = { metres: 0, seconds: 0, climb: null, stretches: [] }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the card says of the places so far, `now` seconds after the start. The time stands when somebody does, as it will
// in the end.
export function liveWay(fixes: Fixes, { track }: Pick<Way, 'track'>, now: number, isPaused: boolean): Live {
  const isSure = surePlaces(fixes)
  const counted = track ? measureTrack(track) : NOTHING
  const lastStep = track?.t.at(-1) ?? fixes.t[isSure.indexOf(true)] ?? now
  const since = isPaused ? 0 : Math.max(0, now - lastStep)
  const kmh = speedNow(fixes)
  const motion = motionOf({ fixes, track, isSure, now, since, kmh })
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

interface Seen {
  fixes: Fixes
  track: Track | null
  isSure: boolean[]
  now: number
  /** seconds since the last step that counts */
  since: number
  kmh: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function motionOf({ fixes, track, isSure, now, since, kmh }: Seen): Motion {
  const last = fixes.t.at(-1)
  const known = isSure.slice(fixes.after.at(-1) ?? 0)
  if (last === undefined) return 'finding'
  if (now - last > LIVE.lostAfter) return 'lost'
  if (!known.at(-1)) return known.includes(true) ? 'unsure' : 'finding'
  if (since > TRACK.standsAfter || kmh < TRACK.stillBelow * KMH) return 'still'
  return (track && kindOf(lately(track, now - LIVE.kindOver))) ?? kindAt(kmh)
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
// As the satellites feel it, and from the places where the phone does not say.
function speedNow(fixes: Fixes, until = fixes.t.length): number {
  const start = fixes.after.findLast((i) => i < until) ?? 0
  const felt = fixes.speed.slice(Math.max(start, until - LIVE.speedOver), until).filter((speed) => speed !== null)
  if (felt.length) return mean(felt) * KMH
  // one place against another is mostly their error: the middle of the newest ones against the middle of those before
  const half = Math.min(LIVE.placesOver, Math.floor((until - start) / 2))
  if (!half) return 0
  const [before, later] = [middleOf(fixes, until - 2 * half, until - half), middleOf(fixes, until - half, until)]
  return (metresBetween(before, later) / Math.max(1, later.t - before.t)) * KMH
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Before the first step that counts, from the first sure place.
function sinceLast(fixes: Fixes, track: Track | null, isSure: boolean[]): number {
  const last = fixes.t.length - 1
  const first = isSure.indexOf(true)
  const [lat, lon] = track ? [track.lat.at(-1), track.lon.at(-1)] : [fixes.lat[first], fixes.lon[first]]
  if (lat === undefined || lon === undefined) return 0
  return metresBetween({ lat, lon }, { lat: fixes.lat[last] ?? lat, lon: fixes.lon[last] ?? lon })
}

const middleOf = ({ t, lat, lon }: Fixes, from: number, to: number): { t: number; lat: number; lon: number } => ({
  t: mean(t.slice(from, to)),
  lat: mean(lat.slice(from, to)),
  lon: mean(lon.slice(from, to)),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The last minutes, a bar for every few seconds, and the newest still grows. Counted where the line of the way is.
function barsOf(fixes: Fixes, track: Track | null, now: number): Bar[] {
  const { bars, barSeconds, barStill } = LIVE
  const newest = Math.floor(now / barSeconds)
  const along = track ? metresAlong(track) : []
  const counted = track?.t.at(-1) ?? -1
  return Array.from({ length: bars }, (_, i): Bar => {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The metres gone at a moment between two steps.
function alongAt(t: number[], along: number[], at: number): number {
  const next = t.findIndex((moment) => moment >= at)
  if (next <= 0) return next ? (along.at(-1) ?? 0) : 0
  const [before = 0, after = 0] = [t[next - 1], t[next]]
  const [from = 0, to = 0] = [along[next - 1], along[next]]
  return from + (after > before ? (at - before) / (after - before) : 0) * (to - from)
}
