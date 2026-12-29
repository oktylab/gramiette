import { type Block, cornersOf } from './building/blocks'
import { type Mesh, pair, type Part, within, WRITTEN } from './houseMesh'
import { MeshPile } from './building/MeshPile'
import { isBeyond, RIM } from './building/outline'
import { outlineOf } from './building/shape'

// The pieces of a corner.
const PIECES = 2
const FACING = 127

// A corner of the band is six whole numbers of 16 bits: its place on the wall, which way the wall faces, whether it is
// the outer edge with the height of the house, and the middle of that house.
export const FOOT = {
  numbers: 6,
  /** metres that count as the whole height */
  highest: 63.5,
}

export interface FootShade extends Mesh {
  /** in the order of the parts of the houses */
  parts: { first: number; count: number }[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A band around each house, along the very line where its walls stand on the ground. The graphics chip gives it its width.
export function footShadeOf(blocks: Block[][], parts: Part[], across: number): FootShade {
  const pile = new MeshPile(FOOT.numbers, 2 * (PIECES + 1) * cornersOf(blocks.flat()))
  const bands = parts.map(({ part }) => {
    const first = pile.count
    for (const block of blocks[part] ?? []) addBand(pile, block, across)
    return { first, count: pile.count - first }
  })
  return { ...pile.done(), parts: bands }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function addBand(pile: MeshPile, block: Block, across: number): void {
  const { rims, ends } = outlineOf(block, PIECES)
  const count = rims.length / RIM
  pile.room(2 * count, 6 * count)
  const placed = (metres: number): number => within((metres / across - 0.5) / WRITTEN.place)
  const [east, south] = [placed(block.middle.x), placed(block.middle.y)]
  const high = Math.min(1, block.top / FOOT.highest) * FACING
  const start = pile.corner
  for (let i = 0; i < rims.length; i += RIM) {
    const [x, y] = [placed(rims[i] ?? 0), placed(rims[i + 1] ?? 0)]
    const facing = pair((rims[i + 2] ?? 0) * FACING, (rims[i + 3] ?? 0) * FACING)
    for (const out of [0, FACING]) {
      const { corners, numbers } = pile
      corners[numbers] = x
      corners[numbers + 1] = y
      corners[numbers + 2] = facing
      corners[numbers + 3] = pair(out, high)
      corners[numbers + 4] = east
      corners[numbers + 5] = south
      pile.numbers += FOOT.numbers
    }
  }
  let first = 0
  for (const end of ends) {
    for (let rim = first; rim < end; rim++) {
      const next = rim + 1 < end ? rim + 1 : first
      if (isCutBetween(rims, rim * RIM, next * RIM, across)) continue
      const [a, b] = [start + 2 * rim, start + 2 * next]
      pile.quad(b, a, a + 1, b + 1)
    }
    first = end
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isCutBetween(rims: number[], from: number, to: number, across: number): boolean {
  return isBeyond(rims[from] ?? 0, rims[to] ?? 0, across) || isBeyond(rims[from + 1] ?? 0, rims[to + 1] ?? 0, across)
}
