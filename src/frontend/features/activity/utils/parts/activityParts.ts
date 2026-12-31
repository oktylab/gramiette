import type { Correction, Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import { PARTS, TRACK } from '@/shared/config/activity/activity'
import { metresBetween, type LinePlace } from '@/shared/calculations/activity/line/line'
import { endsOf, saidOf } from '@/shared/calculations/activity/way/said'
import { momentsOf, type ActivityWay } from '@/shared/calculations/activity/way/way'
import { ActivityJudge } from './ActivityJudge'
import { type ActivityPart } from '@/frontend/schemas/activityParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityParts(
  fixes: Fixes,
  way: Pick<ActivityWay, 'track' | 'at' | 'jumps'>,
  corrections: Correction[] = [],
): ActivityPart[] {
  const { track, at } = way
  const jumps = track ? farJumps(fixes, track, way) : []
  const said = saidOf(fixes, corrections)
  const [begin, last] = endsOf(fixes, said)
  if (!track || last <= begin) return []
  const judge = new ActivityJudge(fixes, { track, jumps }, said)
  const moments = momentsOf(fixes, corrections)
  const [first = begin, end = last] = [at[0], at.at(-1)]
  const inner = at.flatMap((to, step) => (step ? judge.between(at[step - 1] ?? 0, to, step) : []))
  const placeOf = (i: number): LinePlace => ({ lat: fixes.lat[i] ?? 0, lon: fixes.lon[i] ?? 0 })
  const pieces = [...judge.loose(begin, first, null), ...inner, ...judge.loose(end, last, at.length - 1)]
  const parts = pieces.map((piece): ActivityPart => {
    const [began = 0, ended = 0] = [moments[piece.from], moments[piece.to]]
    return {
      isSaid: false,
      isJump: false,
      places: [],
      ids: [],
      strays: [],
      doubtM: 0,
      doubts: [],
      steps: null,
      began,
      ended,
      ...piece,
    }
  })
  return joined(parts).map((part) => ({
    ...part,
    strays: jumps.filter((i) => i > part.from && i < part.to).map(placeOf),
  }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function joined(pieces: ActivityPart[]): ActivityPart[] {
  const parts: ActivityPart[] = []
  for (const piece of pieces) {
    const [before, last] = [parts.at(-2), parts.at(-1)]
    if (last && isSame(last, piece)) parts.splice(-1, 1, both(last, piece))
    else if (before && last && isOneStop(before, last, piece)) parts.splice(-2, 2, both(both(before, last), piece))
    else parts.push(piece)
  }
  return parts
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isSame = (one: ActivityPart, next: ActivityPart): boolean =>
  one.is === next.is && one.isSaid === next.isSaid && one.isJump === next.isJump

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOneStop(before: ActivityPart, step: ActivityPart, after: ActivityPart): boolean {
  if (step.is !== 'gone' || step.isSaid || !isSame(before, after) || before.is !== 'stop') return false
  const [from, to] = [step.places[0], step.places.at(-1)]
  const isNear = !from || !to || metresBetween(from, to) <= PARTS.sameStop.metres
  return isNear && step.ended - step.began <= PARTS.sameStop.seconds
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function both(one: ActivityPart, next: ActivityPart): ActivityPart {
  const isShared = one.ids.at(-1) === next.ids[0]
  return {
    ...one,
    to: next.to,
    doubtM: Math.max(one.doubtM, next.doubtM),
    ended: next.ended,
    places: [...one.places, ...next.places.slice(isShared ? 1 : 0)],
    ids: [...one.ids, ...next.ids.slice(isShared ? 1 : 0)],
    doubts: [...one.doubts, ...next.doubts.slice(isShared ? 1 : 0)],
    steps: one.steps && next.steps ? [one.steps[0], next.steps[1]] : (one.steps ?? next.steps),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function farJumps(fixes: Fixes, track: Track, { at, jumps }: Pick<ActivityWay, 'at' | 'jumps'>): number[] {
  let step = 0
  return jumps.filter((i) => {
    while ((at[step + 1] ?? Infinity) <= i) step++
    const line = { lat: track.lat[step] ?? 0, lon: track.lon[step] ?? 0 }
    return metresBetween(line, { lat: fixes.lat[i] ?? 0, lon: fixes.lon[i] ?? 0 }) > TRACK.worstAccuracy
  })
}
