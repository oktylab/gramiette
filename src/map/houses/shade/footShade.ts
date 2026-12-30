import { type Block, cornersOf } from '@/map/houses/mesh/blocks'
import { type Mesh, MeshPile, type Part } from '@/map/houses/mesh/MeshPile'
import { isBeyond, RIM } from '@/map/houses/mesh/outline'
import { outlineOf } from '@/map/houses/mesh/shape'
import { FACING, pair, within, WRITTEN } from '@/map/houses/mesh/written'

export const FOOT = {
  numbers: 6,
  highest: 63.5,
}

const PIECES = 2

export interface FootShade extends Mesh {
  parts: { first: number; count: number }[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
