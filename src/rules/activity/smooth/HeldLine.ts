import { DRAWN } from '@/config/smooth'
import type { StreetLine } from '@/domain/activity'
import type { Plane, XY } from './Plane'
import { type Seen, type Smooth, smoothed } from './smoothed'
import { Streets } from './Streets'

export interface Numbered extends Seen {
  /** its number among the places of the phone */
  i: number
}

interface Drawn {
  t: number
  at: XY
  isStanding: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The line of a way that is still gone. What is older than some seconds is drawn for good, and what is known better now leads
// out of it little by little, so that nobody sees their way move. Only the last minutes are worked out again each second.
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
  follow(piece: Numbered[], streets: Streets | null): Smooth {
    const first = piece.findIndex(({ i }) => i > this.last)
    const known = piece.slice(0, first < 0 ? piece.length : first).map((seen) => this.heldAt(seen))
    if (first < 0) return { line: known.map(({ at }) => at), isStanding: known.map(({ isStanding }) => isStanding) }
    const before = known.at(-1)
    const from = before ? piece.findIndex(({ t }) => t >= before.t - DRAWN.back) : 0
    const { line, isStanding } = smoothed(piece.slice(from), streets)
    const again = line[first - 1 - from]
    let off = before && again ? ([before.at[0] - again[0], before.at[1] - again[1]] as const) : ([0, 0] as const)
    let t = before?.t ?? 0
    const all = [...known]
    for (const [k, seen] of piece.slice(first).entries()) {
      const [east = 0, north = 0] = line[first + k - from] ?? seen.at
      const left = before ? DRAWN.blend ** (seen.t - t) : 0
      off = [off[0] * left, off[1] * left]
      t = seen.t
      const drawn: Drawn = { t, at: [east + off[0], north + off[1]], isStanding: !!isStanding[first + k - from] }
      this.newest.set(seen.i, drawn)
      all.push(drawn)
    }
    return { line: all.map(({ at }) => at), isStanding: all.map((one) => one.isStanding) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The reading before was only to find out what somebody does.
  again(): void {
    this.newest = new Map()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  keep(now: number): void {
    for (const [i, drawn] of this.newest) {
      if (drawn.t > now - DRAWN.hold) continue
      this.held.set(i, drawn)
      this.last = Math.max(this.last, i)
    }
    this.again()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private heldAt({ i, t, at }: Numbered): Drawn {
    return this.held.get(i) ?? { t, at, isStanding: false }
  }
}
