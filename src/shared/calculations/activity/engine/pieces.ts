import { TRACK } from '@/shared/config/activity/activity'
import { metresBetween } from '@/shared/calculations/activity/line/line'
import type { Place } from './places'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Pieces {
  pieces: Place[][]
  jumps: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function unbrokenPieces(places: Place[], fastest: number): Pieces {
  const pieces: Place[][] = []
  const jumps = new Set<number>()
  let doubted: Place[] = []
  const isPossible = (from: Place, to: Place): boolean =>
    from.isSaid ||
    to.isSaid ||
    metresBetween(from, to) <= fastest * Math.max(1, to.t - from.t) + mayBeOff(from) + mayBeOff(to)
  for (const place of places) {
    const piece = pieces.at(-1)
    const last = piece?.at(-1)
    if (!piece || !last || place.isAfterBreak) {
      pieces.push([place])
      doubted = []
    } else if (isPossible(last, place)) {
      piece.push(place)
      doubted = []
    } else {
      jumps.add(place.i)
      doubted = [...doubted, place].slice(-TRACK.believedAfter)
      const [first = place] = doubted
      if (doubted.length < TRACK.believedAfter || !isPossible(first, place)) continue
      for (const { i } of doubted) jumps.delete(i)
      pieces.push(doubted.map((one, i) => ({ ...one, isAfterBreak: i === 0 })))
      doubted = []
    }
  }
  return { pieces, jumps: [...jumps] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fastestIn(piece: Place[]): number {
  const sure = piece.filter(({ isRough }) => !isRough)
  return sure.reduce((most, place, i) => {
    const before = sure[i - 1]
    if (!before || place.isSaid || before.isSaid) return most
    return Math.max(most, metresBetween(before, place) / Math.max(1, place.t - before.t))
  }, 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const mayBeOff = ({ isRough, off, acc }: Place): number => (isRough ? 3 * Math.max(off, acc) : 0)
