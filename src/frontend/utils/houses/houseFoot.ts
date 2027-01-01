import { HOUSE_FOOT, HOUSE_OUTLINE, HOUSE_WRITTEN } from '@/frontend/config/houses/houseMesh'
import { type HouseBlock, cornersOf } from './houseBlocks'
import { type HouseMade, HousePile, type HousePart } from './HousePile'
import { isBeyond } from './houseOutline'
import { type HouseOutline, outlineOf } from './houseShape'
import { pair, stepsWithin } from './houseWritten'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface HouseFoot extends HouseMade {
  parts: { first: number; count: number }[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function houseFoot(blocks: HouseBlock[][], parts: HousePart[], across: number, pieces = 2): HouseFoot {
  const pile = new HousePile(HOUSE_FOOT.numbers, 2 * (pieces + 1) * cornersOf(blocks.flat()))
  const bands = parts.map(({ part }) => {
    const first = pile.count
    for (const block of blocks[part] ?? []) addBand(pile, outlineOf(block, pieces), block, across)
    return { first, count: pile.count - first }
  })
  return { ...pile.done(), parts: bands }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function addBand(pile: HousePile, { rims, ends }: HouseOutline, block: HouseBlock, across: number): void {
  const count = rims.length / HOUSE_OUTLINE.rimNumbers
  pile.room(2 * count, 6 * count)
  const placed = (metres: number): number => stepsWithin((metres / across - 0.5) / HOUSE_WRITTEN.place)
  const [east, south] = [placed(block.middle.x), placed(block.middle.y)]
  const high = Math.min(1, block.top / HOUSE_FOOT.highestM) * HOUSE_WRITTEN.facing
  const start = pile.corner
  for (let i = 0; i < rims.length; i += HOUSE_OUTLINE.rimNumbers) {
    const [x, y] = [placed(rims[i] ?? 0), placed(rims[i + 1] ?? 0)]
    const facing = pair((rims[i + 2] ?? 0) * HOUSE_WRITTEN.facing, (rims[i + 3] ?? 0) * HOUSE_WRITTEN.facing)
    for (const out of [0, HOUSE_WRITTEN.facing]) {
      const { corners, numbers } = pile
      corners[numbers] = x
      corners[numbers + 1] = y
      corners[numbers + 2] = facing
      corners[numbers + 3] = pair(out, high)
      corners[numbers + 4] = east
      corners[numbers + 5] = south
      pile.numbers += HOUSE_FOOT.numbers
    }
  }
  let first = 0
  for (const end of ends) {
    for (let rim = first; rim < end; rim++) {
      const next = rim + 1 < end ? rim + 1 : first
      if (isCutBetween(rims, rim * HOUSE_OUTLINE.rimNumbers, next * HOUSE_OUTLINE.rimNumbers, across)) continue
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
