import type { StreetLine } from '@/shared/schemas/activity/activityTrack'
import { HALF_WIDTH, NET } from '@/shared/config/activity/smooth'
import { clamp } from '@/shared/utils/numbers'
import { Heap } from '@/shared/calculations/activity/equations/Heap'
import type { Plane, XY } from '@/shared/calculations/activity/equations/Plane'
import { apart } from '@/shared/calculations/activity/equations/xy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Near {
  piece: number
  street: number
  share: number
  foot: XY
  off: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Piece {
  from: number
  to: number
  metres: number
  street: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class Streets {
  private readonly corners: XY[] = []
  private readonly kinds: string[] = []
  private readonly pieces: Piece[] = []
  private readonly next: { to: number; metres: number }[][] = []
  private readonly cells = new Map<string, number[]>()
  private readonly around = new Map<number, Map<number, number>>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(lines: StreetLine[], plane: Plane) {
    const known = new Map<string, number>()
    for (const { kind, lat, lon } of lines) {
      let last: number | null = null
      this.kinds.push(kind)
      for (const [i, north] of lat.entries()) {
        const place = { lat: north, lon: lon[i] ?? 0 }
        const key = `${Math.round(place.lat * NET.perDegree)},${Math.round(place.lon * NET.perDegree)}`
        const corner = known.get(key) ?? this.corner(plane.toMetres(place))
        known.set(key, corner)
        if (last !== null && last !== corner) this.join(last, corner)
        last = corner
      }
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  isPath(street: number): boolean {
    return !((this.kinds[street] ?? '') in HALF_WIDTH) || this.kinds[street] === 'pedestrian'
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  halfWidth(street: number): number {
    return HALF_WIDTH[this.kinds[street] ?? ''] ?? HALF_WIDTH.other ?? 1
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  near([east, north]: XY, metres: number, most: number): Near[] {
    const best = new Map<number, Near>()
    for (const cell of this.cellsAround([east, north], metres)) {
      for (const piece of this.cells.get(cell) ?? []) {
        const near = this.onPiece([east, north], piece)
        if (near.off <= metres && near.off < (best.get(near.street)?.off ?? Infinity)) best.set(near.street, near)
      }
    }
    return [...best.values()].toSorted((one, other) => one.off - other.off).slice(0, most)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  between(from: Near, to: Near): number {
    const [start, end] = [this.pieceAt(from.piece), this.pieceAt(to.piece)]
    if (from.piece === to.piece) return Math.abs(from.share - to.share) * start.metres
    let least = Infinity
    for (const [corner, out] of [
      [start.from, from.share],
      [start.to, 1 - from.share],
    ] as const) {
      const far = this.farFrom(corner)
      for (const [other, back] of [
        [end.from, to.share],
        [end.to, 1 - to.share],
      ] as const)
        least = Math.min(least, out * start.metres + (far.get(other) ?? Infinity) + back * end.metres)
    }
    return least
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  leftOf(piece: number): XY {
    const { from, to, metres } = this.pieceAt(piece)
    const [a, b] = [this.cornerAt(from), this.cornerAt(to)]
    return [-(b[1] - a[1]) / (metres || 1), (b[0] - a[0]) / (metres || 1)]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private onPiece(place: XY, piece: number): Near {
    const { from, to, metres, street } = this.pieceAt(piece)
    const [a, b] = [this.cornerAt(from), this.cornerAt(to)]
    const along = (place[0] - a[0]) * (b[0] - a[0]) + (place[1] - a[1]) * (b[1] - a[1])
    const share = clamp(along / (metres * metres || 1), 0, 1)
    const foot: XY = [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share]
    return { piece, street, share, foot, off: apart(place, foot) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private farFrom(corner: number): Map<number, number> {
    const known = this.around.get(corner)
    if (known) return known
    const far = new Map([[corner, 0]])
    const open = new Heap()
    open.push({ cost: 0, id: corner })
    for (let top = open.pop(); top; top = open.pop()) {
      if (top.cost > (far.get(top.id) ?? 0)) continue
      for (const { to, metres } of this.next[top.id] ?? []) {
        const cost = top.cost + metres
        if (cost > NET.farM || cost >= (far.get(to) ?? Infinity)) continue
        far.set(to, cost)
        open.push({ cost, id: to })
      }
    }
    this.around.set(corner, far)
    return far
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private corner(at: XY): number {
    this.corners.push(at)
    this.next.push([])
    return this.corners.length - 1
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private join(from: number, to: number): void {
    const [a, b] = [this.cornerAt(from), this.cornerAt(to)]
    const metres = apart(a, b)
    const piece = this.pieces.length
    this.pieces.push({ from, to, metres, street: this.kinds.length - 1 })
    this.next[from]?.push({ to, metres })
    this.next[to]?.push({ to: from, metres })
    const steps = Math.ceil(metres / NET.stepM) + 1
    const cells = new Set<string>()
    for (let i = 0; i <= steps; i++) {
      const [x, y] = [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]
      cells.add(`${Math.floor(x / NET.cellM)},${Math.floor(y / NET.cellM)}`)
    }
    for (const cell of cells) this.cells.set(cell, [...(this.cells.get(cell) ?? []), piece])
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private cornerAt(corner: number): XY {
    return this.corners[corner] ?? [0, 0]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private pieceAt(piece: number): Piece {
    return this.pieces[piece] ?? { from: 0, to: 0, metres: 0, street: 0 }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private cellsAround([east, north]: XY, metres: number): string[] {
    const reach = Math.ceil(metres / NET.cellM)
    const [column, row] = [Math.floor(east / NET.cellM), Math.floor(north / NET.cellM)]
    const side = Array.from({ length: 2 * reach + 1 }, (_, i) => i - reach)
    return side.flatMap((x) => side.map((y) => `${column + x},${row + y}`))
  }
}
