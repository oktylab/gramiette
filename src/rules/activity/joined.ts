import { PARTS } from '@/config/activity'
import { metresBetween } from './distance'
import type { Part } from './partsOf'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Steps of the same kind are one part, and no second is left between two of them.
export function joined(pieces: Part[]): Part[] {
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
// A phone that lies still seems to take a step now and then.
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
