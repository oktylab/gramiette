import { PARTS } from '@/config/activity'
import type { Correction, Fixes } from '@/domain/activity'
import { metresBetween, type Place } from '@/rules/activity/line/line'
import { endsOf, saidOf } from '@/rules/activity/way/saidOf'
import { momentsOf, type Way } from '@/rules/activity/way/wayOf'
import { farJumps } from './farJumps'
import { Judge, type Part } from './Judge'

const NO_PART = {
  isSaid: false,
  isJump: false,
  places: [],
  ids: [],
  strays: [],
  doubtM: 0,
  doubts: [],
  steps: null,
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function joined(pieces: Part[]): Part[] {
  const parts: Part[] = []
  for (const piece of pieces) {
    const [before, last] = [parts.at(-2), parts.at(-1)]
    if (last && isSame(last, piece)) parts.splice(-1, 1, both(last, piece))
    else if (before && last && isOneStop(before, last, piece)) parts.splice(-2, 2, both(both(before, last), piece))
    else parts.push(piece)
  }
  return parts
}

const isSame = (one: Part, next: Part): boolean =>
  one.is === next.is && one.isSaid === next.isSaid && one.isJump === next.isJump

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOneStop(before: Part, step: Part, after: Part): boolean {
  if (step.is !== 'gone' || step.isSaid || !isSame(before, after) || before.is !== 'stop') return false
  const [from, to] = [step.places[0], step.places.at(-1)]
  const isNear = !from || !to || metresBetween(from, to) <= PARTS.sameStop.metres
  return isNear && step.ended - step.began <= PARTS.sameStop.seconds
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function both(one: Part, next: Part): Part {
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
export function partsOf(
  fixes: Fixes,
  way: Pick<Way, 'track' | 'at' | 'jumps'>,
  corrections: Correction[] = [],
): Part[] {
  const { track, at } = way
  const jumps = track ? farJumps(fixes, track, way) : []
  const said = saidOf(fixes, corrections)
  const [begin, last] = endsOf(fixes, said)
  if (!track || last <= begin) return []
  const judge = new Judge(fixes, { track, jumps }, said)
  const moments = momentsOf(fixes, corrections)
  const [first = begin, end = last] = [at[0], at.at(-1)]
  const inner = at.flatMap((to, step) => (step ? judge.between(at[step - 1] ?? 0, to, step) : []))
  const placeOf = (i: number): Place => ({ lat: fixes.lat[i] ?? 0, lon: fixes.lon[i] ?? 0 })
  const pieces = [...judge.loose(begin, first, null), ...inner, ...judge.loose(end, last, at.length - 1)]
  const parts = pieces.map((piece): Part => {
    const [began = 0, ended = 0] = [moments[piece.from], moments[piece.to]]
    return { ...NO_PART, began, ended, ...piece }
  })
  return joined(parts).map((part) => ({
    ...part,
    strays: jumps.filter((i) => i > part.from && i < part.to).map(placeOf),
  }))
}
