import { type Block, cornersOf } from './building/blocks'
import type { Site } from './groundHeights'
import { MeshPile } from './building/MeshPile'
import { RIM, WALL } from './building/outline'
import { roofAt } from './building/roof'
import { isAgain, shapeOf } from './building/shape'

// Metres that a wall goes on below the ground, so that none ends above it where a hill bends under a long house.
const BELOW_M = 12
// From far to near: the pieces of a corner and the rows of the edge of a roof. The first has hard edges.
const DETAILS = [
  { pieces: 0, rows: 0 },
  { pieces: 1, rows: 1 },
  { pieces: 3, rows: 3 },
  { pieces: 7, rows: 6 },
] as const

// A corner is eight whole numbers of 16 bits: its place, its height and that of the ground under it, which way it faces
// with the number of its colour, and the middle of its house.
export const WRITTEN = {
  numbers: 8,
  /** shares of the tile for each step, from its middle */
  place: 1.2 / 65_534,
  /** metres for each step, from the base of the tile */
  height: 0.03,
}
const MOST = 32_767
const FACING = 127

export interface Mesh {
  corners: Int16Array
  order: Uint32Array
}

// Where the houses of one part of the tile stand in its mesh, and the box they fill.
export interface Part {
  part: number
  first: number
  count: number
  /** as shares of the tile, the heights in metres above the sea */
  box: { west: number; east: number; north: number; south: number; low: number; high: number }
}

export interface MeshSite extends Site {
  /** metres above the sea that the heights are counted from */
  base: number
}

// The corners above one place of the outline, from below the ground up to the roof.
interface Row {
  /** how much of it faces outwards, and how much upwards */
  out: number
  up: number
  isBelow: boolean
}

// What all corners of one house share.
interface Built {
  block: Block
  edge: number
  /** its middle as it is written */
  east: number
  south: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Those that lie in the tile beside are drawn there.
export function meshOf(blocks: Block[], level: number, site: MeshSite): Mesh {
  const mesh = new HouseMesh(site, level, cornersOf(blocks))
  for (const block of blocks) if (!block.isBeside) mesh.add(block)
  return mesh.pile.done()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The whole tile as it looks from far, part by part.
export function farMeshOf(blocks: Block[][], site: MeshSite): Mesh & { parts: Part[] } {
  const mesh = new HouseMesh(site, 0, cornersOf(blocks.flat()))
  const parts = blocks.flatMap((here, part): Part[] => {
    const first = mesh.pile.count
    for (const block of here) if (!block.isBeside) mesh.add(block)
    const count = mesh.pile.count - first
    return count ? [{ part, first, count, box: boxOf(here, site) }] : []
  })
  return { ...mesh.pile.done(), parts }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class HouseMesh {
  readonly pile: MeshPile
  private readonly site: MeshSite
  private readonly pieces: number
  private readonly rows: Row[]
  // Walls that stand above each other; a roof with a hard edge has corners of its own above them.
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
    // a sharp corner is two places, a round one all of its pieces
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
  // The walls along one outline. `lids` are the corners that the roof lies on.
  private stand(rims: number[], { first, end }: { first: number; end: number }, built: Built, lids: number[]): void {
    const { pile, rows } = this
    const begin = pile.corner
    let before = begin
    for (let rim = first; rim < end; rim++) {
      const at = pile.corner
      this.column(rims, rim * RIM, built)
      // between the two rims of a sharp corner is no wall, and the roof has one corner there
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
  // From one column of corners to the next.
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

// Whole steps that fit into 16 bits.
export const within = (steps: number): number => Math.round(Math.min(MOST, Math.max(-MOST, steps)))

// Two numbers of 8 bits as one of 16.
export const pair = (low: number, high: number): number =>
  (((Math.round(high) & 255) << 24) >> 16) | (Math.round(low) & 255)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function boxOf(blocks: Block[], { across, groundAt }: Site): Part['box'] {
  const box = { west: Infinity, east: -Infinity, north: Infinity, south: -Infinity, low: Infinity, high: -Infinity }
  for (const { rings, roof, middle } of blocks)
    for (let i = 0; i < (rings[0]?.length ?? 0); i += WALL) {
      const [cornerX, cornerY] = [rings[0]?.[i] ?? 0, rings[0]?.[i + 1] ?? 0]
      const [x, y] = [cornerX / across, cornerY / across]
      box.west = Math.min(box.west, x)
      box.east = Math.max(box.east, x)
      box.north = Math.min(box.north, y)
      box.south = Math.max(box.south, y)
      box.low = Math.min(box.low, groundAt(x, y))
      box.high = Math.max(box.high, roofAt(roof, middle, cornerX, cornerY))
    }
  return box
}
