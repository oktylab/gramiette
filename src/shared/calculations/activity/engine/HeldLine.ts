import type { StreetLine } from '@/shared/schemas/activity/activityTrack'
import { DRAWN, ROUGH } from '@/shared/config/activity/smooth'
import type { Plane, XY } from '@/shared/calculations/activity/equations/Plane'
import type { Place } from './places'
import { Streets } from './Streets'
import { type LineGiven, type Worked, worked } from './worked'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Drawn {
  t: number
  at: XY
  isStanding: boolean
  isGuessed: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class HeldLine {
  private readonly held = new Map<number, Drawn>()
  private newest = new Map<number, Drawn>()
  private last = -1
  private net: { lines: StreetLine[]; streets: Streets } | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  streets(lines: StreetLine[], plane: Plane): Streets {
    if (this.net?.lines !== lines) this.net = { lines, streets: new Streets(lines, plane) }
    return this.net.streets
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  follow(piece: Place[], given: LineGiven): Worked {
    const { plane } = given
    const first = piece.findIndex((place) => this.momentOf(place) > this.last)
    const known = piece
      .slice(0, first < 0 ? piece.length : first)
      .map((place, k) => this.heldAt(plane.toMetres(place), k, piece))
    if (first < 0) return { line: known.map(({ at }) => at), isStanding: known.map(({ isStanding }) => isStanding) }
    const before = known.at(-1)
    const from = before ? this.backFrom(before, piece) : 0
    const { line, isStanding } = worked(piece.slice(from), given)
    const again = line[first - 1 - from]
    let off = before && again ? ([before.at[0] - again[0], before.at[1] - again[1]] as const) : ([0, 0] as const)
    let t = before?.t ?? 0
    const all = [...known]
    const isGuessed = this.guessedIn(piece)
    for (const [k, seen] of piece.slice(first).entries()) {
      const [east = 0, north = 0] = line[first + k - from] ?? plane.toMetres(seen)
      const left = before ? DRAWN.blend ** (seen.t - t) : 0
      off = [off[0] * left, off[1] * left]
      t = seen.t
      const drawn: Drawn = {
        t,
        at: [east + off[0], north + off[1]],
        isStanding: !!isStanding[first + k - from],
        isGuessed: !!isGuessed[first + k],
      }
      this.newest.set(this.momentOf(seen), drawn)
      all.push(drawn)
    }
    return { line: all.map(({ at }) => at), isStanding: all.map((one) => one.isStanding) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  again(): void {
    this.newest = new Map()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  keep(now: number): void {
    for (const [i, drawn] of this.newest) {
      if (drawn.t > now - (drawn.isGuessed ? ROUGH.overMost : DRAWN.hold)) break
      this.held.set(i, drawn)
      this.last = Math.max(this.last, i)
    }
    this.again()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private heldAt(at: XY, k: number, piece: Place[]): Drawn {
    const [t, own] = [piece[k]?.t ?? 0, this.drawnAt(piece[k])]
    if (own) return own
    const [before, after] = [this.beside(piece, k, -1), this.beside(piece, k, 1)]
    if (!before || !after) return { t, at: before?.at ?? after?.at ?? at, isStanding: false, isGuessed: false }
    const share = after.t > before.t ? (t - before.t) / (after.t - before.t) : 0
    const along = (axis: 0 | 1): number => before.at[axis] + share * (after.at[axis] - before.at[axis])
    const [isStanding, isGuessed] = [before.isStanding && after.isStanding, before.isGuessed && after.isGuessed]
    return { t, at: [along(0), along(1)], isStanding, isGuessed }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private backFrom({ t: last, isGuessed }: Drawn, piece: Place[]): number {
    const back = isGuessed ? ROUGH.overMost : DRAWN.back
    return piece.findIndex(({ t }) => t >= last - back)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private guessedIn(piece: Place[]): boolean[] {
    let isRoughNext = true
    return piece
      .toReversed()
      .map(({ isRough, isBeside, isOfNetworks }) => {
        if (!isBeside) isRoughNext = isRough
        return isRough && isRoughNext && !(isBeside && isOfNetworks)
      })
      .toReversed()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private beside(piece: Place[], k: number, way: 1 | -1): Drawn | null {
    for (let j = k + way; ; j += way) {
      const seen = piece[j]
      const drawn = this.drawnAt(seen)
      if (!seen || drawn) return drawn ?? null
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private drawnAt(place: Place | undefined): Drawn | null {
    return (place && this.held.get(this.momentOf(place))) ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private momentOf({ t, isOfNetworks }: Place): number {
    return Math.round(t * 20) + (isOfNetworks ? 1 : 0)
  }
}
