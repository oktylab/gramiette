import { type Block, PARTS } from './blocks'
import type { Rim } from './outline'
import { roofAt } from './roof'
import { shapeOf } from './shape'
import type { Site } from './site'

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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function meshOf(blocks: Block[], level: number, site: MeshSite): Mesh {
  const mesh = new HouseMesh(site)
  for (const block of blocks) mesh.add(block, level)
  return mesh.done()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The whole tile as it looks from far, part by part.
export function farMeshOf(blocks: Block[], site: MeshSite): Mesh & { parts: Part[] } {
  const mesh = new HouseMesh(site)
  const parts = Array.from({ length: PARTS * PARTS }, (_, part) => {
    const first = mesh.count
    const here = blocks.filter((block) => block.part === part)
    for (const block of here) if (!block.isBeside) mesh.add(block, 0)
    return { part, first, count: mesh.count - first, box: boxOf(here, site) }
  })
  return { ...mesh.done(), parts: parts.filter(({ count }) => count) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class HouseMesh {
  private readonly site: MeshSite
  private readonly numbers: number[] = []
  private readonly order: number[] = []
  private block = { middle: [0, 0], tint: 0 }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(site: MeshSite) {
    this.site = site
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get count(): number {
    return this.order.length
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  done(): Mesh {
    return { corners: new Int16Array(this.numbers), order: new Uint32Array(this.order) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  add(block: Block, level: number): void {
    const { pieces, rows } = DETAILS[level] ?? DETAILS[0]
    const { middle, tint } = block
    this.block = { middle: [this.placed(middle.x), this.placed(middle.y)], tint }
    const { rims, order, edge } = shapeOf(block, pieces, this.site.across)
    this.build(rims, order, { block, edge, rows })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private build(
    rims: Rim[][],
    roof: number[],
    { block, edge, rows }: { block: Block; edge: number; rows: number },
  ): void {
    const lids: number[] = []
    for (const ring of rims) {
      const columns = ring.map((rim) => {
        const ground = this.site.groundAt({ x: rim.x / this.site.across, y: rim.y / this.site.across })
        const top = roofAt(block.roof, block.middle, rim)
        const column = [this.corner(rim, 0, ground - BELOW_M, ground)]
        for (let row = 0; row <= rows; row++) {
          const lean = rows ? (Math.PI / 2) * (row / rows) : 0
          column.push(this.corner(rim, lean, top - edge * (1 - Math.sin(lean)), ground))
        }
        // a roof with a hard edge has corners of its own
        lids.push(rows ? (column.at(-1) ?? 0) : this.corner(rim, Math.PI / 2, top, ground))
        return column
      })
      for (const [i, from] of columns.entries()) this.wall(from, columns[(i + 1) % columns.length] ?? from)
    }
    for (const i of roof) this.order.push(lids[i] ?? 0)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private wall(from: number[], to: number[]): void {
    for (let row = 0; row + 1 < from.length; row++) {
      const [a = 0, d = 0] = from.slice(row, row + 2)
      const [b = 0, c = 0] = to.slice(row, row + 2)
      this.order.push(a, b, c, a, c, d)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `lean`: 0 stands on the wall, and a quarter turn on the roof.
  private corner(rim: Rim, lean: number, height: number, ground: number): number {
    const back = rim.back * (1 - Math.cos(lean))
    const [flat, up] = [FACING * Math.cos(lean), FACING * Math.sin(lean)]
    const { middle, tint } = this.block
    this.numbers.push(
      this.placed(rim.x - rim.east * back),
      this.placed(rim.y - rim.south * back),
      this.raised(height),
      this.raised(ground),
      pair(rim.east * flat, rim.south * flat),
      pair(up, tint),
      ...middle,
    )
    return this.numbers.length / WRITTEN.numbers - 1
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
  const corners = blocks.flatMap(({ rings }) => rings[0] ?? [])
  const [x, y] = [corners.map((corner) => corner.x / across), corners.map((corner) => corner.y / across)]
  const grounds = corners.map((_, i) => groundAt({ x: x[i] ?? 0, y: y[i] ?? 0 }))
  return {
    west: least(x),
    east: most(x),
    north: least(y),
    south: most(y),
    low: least(grounds),
    high: most(blocks.flatMap(({ roof, middle, rings }) => (rings[0] ?? []).map((at) => roofAt(roof, middle, at)))),
  }
}

const least = (values: number[]): number => values.reduce((one, other) => Math.min(one, other), Infinity)
const most = (values: number[]): number => values.reduce((one, other) => Math.max(one, other), -Infinity)
