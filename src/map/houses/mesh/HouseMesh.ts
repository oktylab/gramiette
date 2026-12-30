import type { Block } from './blocks'
import { MeshPile } from './MeshPile'
import { RIM } from './outline'
import { roofAt } from './roof'
import { isAgain, shapeOf } from './shape'
import { FACING, type MeshSite, pair, within, WRITTEN } from './written'

const BELOW_M = 12

const DETAILS = [
  { pieces: 0, rows: 0 },
  { pieces: 1, rows: 1 },
  { pieces: 3, rows: 3 },
  { pieces: 7, rows: 6 },
] as const

interface Row {
  out: number
  up: number
  isBelow: boolean
}

interface Built {
  block: Block
  edge: number
  east: number
  south: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class HouseMesh {
  readonly pile: MeshPile
  private readonly site: MeshSite
  private readonly pieces: number
  private readonly rows: Row[]
  private readonly walls: number

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(site: MeshSite, level: number, corners: number) {
    const { pieces, rows } = DETAILS[level] ?? DETAILS[0]
    this.site = site
    this.pieces = pieces
    this.walls = rows + 1
    const leans = Array.from({ length: rows + 1 }, (_, row) => (rows ? (Math.PI / 2) * (row / rows) : 0))
    this.rows = [0, ...leans, ...(rows ? [] : [Math.PI / 2])].map((lean, i) => ({
      out: Math.cos(lean),
      up: Math.sin(lean),
      isBelow: i === 0,
    }))
    this.pile = new MeshPile(WRITTEN.numbers, corners * Math.max(2, pieces + 1) * this.rows.length)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  add(block: Block): void {
    const { pile, rows, walls } = this
    const { rims, ends, order, edge } = shapeOf(block, this.pieces)
    const count = rims.length / RIM
    pile.room(count * rows.length, count * walls * 6 + order.length)
    const built = { block, edge, east: this.placed(block.middle.x), south: this.placed(block.middle.y) }
    const lids: number[] = []
    let first = 0
    for (const end of ends) {
      this.stand(rims, { first, end }, built, lids)
      first = end
    }
    for (const lid of order) pile.order[pile.count++] = lids[lid] ?? 0
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private stand(rims: number[], { first, end }: { first: number; end: number }, built: Built, lids: number[]): void {
    const { pile, rows } = this
    const begin = pile.corner
    let before = begin
    for (let rim = first; rim < end; rim++) {
      const at = pile.corner
      this.column(rims, rim * RIM, built)
      if (rim === first || !isAgain(rims, rim)) {
        lids.push(at + rows.length - 1)
        if (rim > first) this.wall(before, at)
      }
      before = at
    }
    this.wall(before, begin)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private wall(from: number, to: number): void {
    const { pile, walls } = this
    for (let row = 0; row < walls; row++) pile.quad(from + row, to + row, to + row + 1, from + row + 1)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private column(rims: number[], i: number, { block, edge, east, south }: Built): void {
    const { site, pile, rows } = this
    const [x, y, back] = [rims[i] ?? 0, rims[i + 1] ?? 0, rims[i + 4] ?? 0]
    const [facingEast, facingSouth] = [rims[i + 2] ?? 0, rims[i + 3] ?? 0]
    const ground = site.groundAt(x / site.across, y / site.across)
    const top = roofAt(block.roof, block.middle, x, y)
    const under = this.raised(ground)
    const [wallX, wallY] = [this.placed(x), this.placed(y)]
    const { corners } = pile
    for (const { out, up, isBelow } of rows) {
      const [less, flat, at] = [back * (1 - out), FACING * out, pile.numbers]
      corners[at] = less ? this.placed(x - facingEast * less) : wallX
      corners[at + 1] = less ? this.placed(y - facingSouth * less) : wallY
      corners[at + 2] = this.raised(isBelow ? ground - BELOW_M : top - edge * (1 - up))
      corners[at + 3] = under
      corners[at + 4] = pair(facingEast * flat, facingSouth * flat)
      corners[at + 5] = pair(FACING * up, block.tint)
      corners[at + 6] = east
      corners[at + 7] = south
      pile.numbers += WRITTEN.numbers
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private placed(metres: number): number {
    return within((metres / this.site.across - 0.5) / WRITTEN.place)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private raised(metres: number): number {
    return within((metres - this.site.base) / WRITTEN.height)
  }
}
