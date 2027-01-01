import { TRACK } from '@/shared/config/activity/activity'
import { metresBetween } from '@/shared/calculations/activity/line/line'
import type { Plane } from '@/shared/calculations/activity/equations/Plane'
import type { Place } from './places'
import { lostAfter } from './lineMoments'
import type { Worked } from './worked'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface DrawnStep extends Place {
  isGuessed: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawn(piece: Place[], { line, isStanding }: Worked, plane: Plane): DrawnStep[] {
  const steps: DrawnStep[] = []
  for (const [i, place] of piece.entries()) {
    const at = line[i]
    const isGuessed = place.isRough && !place.isBeside
    const step = { ...place, ...(at && !place.isFixed && plane.toPlace(at)), isGuessed: isGuessed && !isStanding[i] }
    const before = steps.at(-1)
    const isFar = !isStanding[i] && !!before && metresBetween(before, step) >= TRACK.leastStep
    if (
      isFar ||
      place.isFixed ||
      place.isEdge ||
      isTurn(isStanding, i) ||
      (isGuessed && i === piece.length - 1) ||
      isBesideGap(piece, i)
    )
      steps.push(step)
  }
  return steps
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isTurn(isStanding: boolean[], i: number): boolean {
  if (i > 0 && i === isStanding.length - 1) return isStanding.includes(false)
  return isStanding[i] !== isStanding[i - 1] || isStanding[i] !== isStanding[i + 1]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isBesideGap(piece: Place[], i: number): boolean {
  const [before, here, after] = [piece[i - 1], piece[i], piece[i + 1]]
  const isGap = (from: Place | undefined, to: Place | undefined): boolean =>
    !!from && !!to && to.t - from.t > lostAfter(from)
  return isGap(before, here) || isGap(here, after)
}
