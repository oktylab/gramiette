import type { Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import { LIVE, TRACK } from '@/shared/config/activity/activity'
import type { ActivityKind } from '@/shared/enums/activity'
import { kindAt, kindOfTrack } from '@/shared/calculations/activity/line/kind'
import { metresBetween, placeOn } from '@/shared/calculations/activity/line/line'
import { measureTrack, type TrackFigures } from '@/shared/calculations/activity/line/measureTrack'
import { hasOnlyTime } from '@/shared/calculations/activity/way/arrival'
import { activitySpeedNow } from './activitySpeedNow'
import type { ActivityWay } from '@/shared/calculations/activity/engine/activityEngine'
import type { ActivityWhole } from './activityWhole'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ActivityMotion = 'finding' | 'unsure' | 'lost' | 'still' | ActivityKind

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityMoment {
  now: number
  goesSince: number | null
  clock: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityNow extends TrackFigures {
  motion: ActivityMotion
  kind: ActivityKind
  kmh: number
  secondsPerM: number
  unsureM: number
  isAllGuessed: boolean
  acc: number | null
  canFinish: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Seen {
  fixes: Fixes
  whole: ActivityWay
  trusts: ActivityWay['trusts']
  last: number
  now: number
  goesSince: number
  kmh: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityNow({ fixes, way: whole }: ActivityWhole, moment: ActivityMoment): ActivityNow {
  const { now, goesSince, clock } = moment
  const { track, at, kind } = whole
  const kmh = activitySpeedNow(fixes)
  const { trusts } = whole
  const last = trusts.findLastIndex((trust) => trust !== 'beside')
  const seen = { fixes, whole, trusts, last, now, kmh, goesSince: goesSince ?? 0 }
  const motion = motionOf(seen)
  const known = goesSince === null ? 0 : at.findLastIndex((i) => trusts[i] === 'sure') + 1
  const all = figuresOf(track, at.length)
  const counted = known ? figuresOf(track, known) : all
  const isHeard = (fixes.t[last] ?? 0) >= (goesSince ?? 0)
  const isWaiting = !track && hasOnlyTime(fixes, clock)
  return {
    ...counted,
    seconds: isWaiting ? clock : all.seconds + secondsSince(seen, goesSince === null ? 'still' : motion),
    motion,
    kind: kind ?? 'foot',
    kmh: motion === 'still' ? 0 : kmh,
    secondsPerM: counted.metres ? counted.seconds / counted.metres : 0,
    unsureM: all.metres - counted.metres + metresSince(seen),
    isAllGuessed: !known,
    acc: isHeard ? (fixes.acc[last] ?? null) : null,
    canFinish: !!track || isWaiting,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function figuresOf(track: Track | null, steps: number): TrackFigures {
  if (!track) return { metres: 0, seconds: 0, climb: null, stretches: [] }
  return measureTrack(steps < track.t.length ? sliced(track, 0, steps) : track)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function motionOf({ fixes, whole, trusts, last, now, kmh, goesSince }: Seen): ActivityMotion {
  const { track, at, isStanding } = whole
  const heard = fixes.t[last]
  if (heard === undefined) return 'finding'
  if (now - Math.max(heard, goesSince) > (trusts[last] === 'rough' ? LIVE.roughLostAfter : LIVE.lostAfter))
    return 'lost'
  if (heard < goesSince) return 'finding'
  if (trusts[last] !== 'sure') return 'unsure'
  if (isStanding) return 'still'
  if (!track) return kindAt(kmh)
  const lately = track.t.findIndex((t) => t >= now - LIVE.kindOver)
  const from = Math.max(0, lately, at.findLastIndex((i) => trusts[i] === 'rough') + 1)
  return kindOfTrack(sliced(track, from, at.length)) ?? kindAt(kmh)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function secondsSince({ fixes, whole, trusts, last, now, goesSince }: Seen, motion: ActivityMotion): number {
  if (motion === 'still' || motion === 'finding') return 0
  const isEstimated = trusts[last] === 'rough'
  const step = whole.track?.t.at(-1)
  const first = fixes.t.find((t, i) => t >= goesSince && (trusts[i] === 'rough' || trusts[i] === 'sure')) ?? now
  const later = step === undefined || isEstimated ? first : now
  const from = step !== undefined && step >= goesSince ? step : later
  return Math.max(0, Math.min(now - from, isEstimated ? LIVE.roughLostAfter : TRACK.standsAfter))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function metresSince({ fixes, whole: { track, at }, trusts, last }: Seen): number {
  const first = trusts.indexOf('sure')
  if (trusts[last] === 'sure' || trusts[at.at(-1) ?? -1] === 'rough' || (!track && first < 0)) return 0
  const from = track ? placeOn(track, track.t.length - 1) : placeOn(fixes, first)
  return metresBetween(from, placeOn(fixes, last))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sliced({ t, lat, lon, h, after, air, moved }: Track, from: number, to: number): Track {
  const inside = (steps: number[]): number[] => steps.flatMap((i) => (i > from && i < to ? [i - from] : []))
  return {
    v: 1,
    air,
    t: t.slice(from, to),
    lat: lat.slice(from, to),
    lon: lon.slice(from, to),
    h: h.slice(from, to),
    after: inside(after),
    ...(moved && { moved: inside(moved) }),
  }
}
