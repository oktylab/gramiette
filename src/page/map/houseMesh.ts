import earcut from 'earcut'
import type { Corner, House } from './houses'

// Metres that a roof is rounded at its edge, and that a wall goes on below the ground.
const ROUND_M = 0.9
const BELOW_M = 3
// A roof stays at least this far above the highest ground at its walls.
const CLEAR_M = 2.5
// Bytes of one corner: four numbers and a direction.
export const CORNER_BYTES = 20

export interface Mesh {
  /** x, y as shares of the tile, metres above the sea, metres of the ground there, and which way it faces */
  corners: ArrayBuffer
  order: Uint32Array
}

export interface Site {
  /** metres that the tile is wide */
  across: number
  /** metres above the sea, already raised as the hills are */
  groundAt: (corner: Corner) => number
}

interface Facing {
  east: number
  south: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// All houses of a tile as one body: walls that go down into the ground, a round edge, and a roof.
export function meshOf(houses: House[], site: Site): Mesh {
  const mesh = new MeshBuilder()
  for (const house of houses) addHouse(mesh, house, site)
  return mesh.done()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class MeshBuilder {
  private readonly numbers: number[] = []
  private readonly facing: number[] = []
  private readonly order: number[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `up`: 0 for a wall, 1 for a roof.
  corner({ x, y }: Corner, height: number, ground: number, { east, south, up }: Facing & { up: number }): number {
    this.numbers.push(x, y, height, ground)
    this.facing.push(127 * east, 127 * south, 127 * up)
    return this.numbers.length / 4 - 1
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  triangles(...corners: number[]): void {
    for (const corner of corners) this.order.push(corner)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  done(): Mesh {
    const count = this.numbers.length / 4
    const corners = new ArrayBuffer(count * CORNER_BYTES)
    const [floats, bytes] = [new Float32Array(corners), new Int8Array(corners)]
    for (let i = 0; i < count; i++) {
      floats.set(this.numbers.slice(4 * i, 4 * i + 4), 5 * i)
      bytes.set(this.facing.slice(3 * i, 3 * i + 3), CORNER_BYTES * i + 16)
    }
    return { corners, order: new Uint32Array(this.order) }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function addHouse(mesh: MeshBuilder, { rings, top }: House, site: Site): void {
  const walls = rings.map((ring) => cleaned(ring, site.across)).filter((ring) => ring.length > 2)
  const [outer] = walls
  if (!outer) return
  const grounds = outer.map(site.groundAt)
  const ground = grounds.reduce((sum, metres) => sum + metres, 0) / grounds.length
  const roof = Math.max(ground + top, Math.max(...grounds) + CLEAR_M)
  const round = Math.min(ROUND_M, top / 4)

  const flat: number[] = []
  const holes: number[] = []
  const roofCorners: number[] = []
  for (const ring of walls) {
    if (flat.length) holes.push(flat.length / 2)
    const facings = ring.map((corner, i) => facingOf(corner, after(ring, i)))
    const inner = ring.map((_, i) => inset(ring, facings, i, round / site.across))
    for (const [i, corner] of ring.entries()) {
      const next = (i + 1) % ring.length
      const facing = facings[i]
      const [to, innerFrom, innerTo] = [ring[next], inner[i], inner[next]]
      if (!facing || !to || !innerFrom || !innerTo) continue
      const [groundFrom, groundTo] = [site.groundAt(corner), site.groundAt(to)]
      const wall = { ...facing, up: 0 }
      const lid = { east: 0, south: 0, up: 1 }
      const a = mesh.corner(corner, groundFrom - BELOW_M, groundFrom, wall)
      const b = mesh.corner(to, groundTo - BELOW_M, groundTo, wall)
      const c = mesh.corner(to, roof - round, groundTo, wall)
      const d = mesh.corner(corner, roof - round, groundFrom, wall)
      const e = mesh.corner(innerTo, roof, ground, lid)
      const f = mesh.corner(innerFrom, roof, ground, lid)
      mesh.triangles(a, b, c, a, c, d, d, c, e, d, e, f)
      flat.push(innerFrom.x, innerFrom.y)
      roofCorners.push(f)
    }
  }
  mesh.triangles(...earcut(flat, holes).map((i) => roofCorners[i] ?? 0))
}

const after = (ring: Corner[], i: number): Corner => ring[(i + 1) % ring.length] ?? { x: 0, y: 0 }

// Without the corners that lie on the one before.
const cleaned = (ring: Corner[], across: number): Corner[] =>
  ring.filter((corner, i) => {
    const next = after(ring, i)
    return Math.hypot(next.x - corner.x, next.y - corner.y) * across > 0.2
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function facingOf(from: Corner, to: Corner): Facing {
  const long = Math.hypot(to.x - from.x, to.y - from.y)
  return { east: (to.y - from.y) / long, south: (from.x - to.x) / long }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A corner moved inwards from both of its walls, and never over a short wall beside it.
function inset(ring: Corner[], facings: Facing[], i: number, by: number): Corner {
  const [corner, before, next] = [ring[i], ring.at(i - 1), after(ring, i)]
  const [one, two] = [facings.at(i - 1), facings[i]]
  if (!corner || !before || !one || !two) return { x: 0, y: 0 }
  const shortest = Math.min(
    Math.hypot(corner.x - before.x, corner.y - before.y),
    Math.hypot(next.x - corner.x, next.y - corner.y),
  )
  const sharp = Math.max(0.4, 1 + one.east * two.east + one.south * two.south)
  const far = Math.min(by, 0.35 * shortest) / sharp
  return { x: corner.x - (one.east + two.east) * far, y: corner.y - (one.south + two.south) * far }
}
