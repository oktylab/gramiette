import type { House } from './houses'
import { areaOf, cleaned, lengthOf, type Point } from './outline'
import type { Site } from './site'
import { tintsOf } from './tints'

// A roof stays at least this far above the highest ground at its walls.
const CLEAR_M = 2.5
// A tile is drawn in this many parts each way, so that only those in sight cost anything.
export const PARTS = 8

// A house that is ready to be built, in metres from the first corner of its tile.
export interface Block {
  /** its outer wall, then its yards */
  rings: Point[][]
  middle: Point
  /** metres above its own ground */
  top: number
  /** metres above the sea */
  roof: number
  /** how wide it is on the whole: that of a long street of houses is their depth */
  wide: number
  part: number
  /** which of the colours it has */
  tint: number
  /** all of it lies in the tile beside, which draws it; here it only shades the ground */
  isBeside: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function blocksOf(houses: House[], site: Site): Block[] {
  const blocks = houses.flatMap((house) => blockOf(house, site) ?? [])
  const tints = tintsOf(blocks, site.across)
  return blocks.map((block, i) => ({ ...block, tint: tints[i] ?? 0 }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function blockOf({ rings, top }: House, { across, groundAt }: Site): Omit<Block, 'tint'> | null {
  const walls = rings
    .map((ring) => cleaned(ring.map(({ x, y }) => ({ x: x * across, y: y * across }))))
    .filter((ring) => ring.length > 2)
    .map((ring, i) => (areaOf(ring) > 0 === (i === 0) ? ring : ring.toReversed()))
  const [outer] = walls
  if (!outer) return null
  const grounds = outer.map(({ x, y }) => groundAt({ x: x / across, y: y / across }))
  const ground = grounds.reduce((sum, metres) => sum + metres, 0) / grounds.length
  const middle = {
    x: outer.reduce((sum, { x }) => sum + x, 0) / outer.length,
    y: outer.reduce((sum, { y }) => sum + y, 0) / outer.length,
  }
  const area = walls.reduce((sum, ring) => sum + areaOf(ring), 0)
  return {
    rings: walls,
    middle,
    top,
    roof: Math.max(ground + top, Math.max(...grounds) + CLEAR_M),
    wide: (2 * area) / walls.reduce((sum, ring) => sum + lengthOf(ring), 0),
    part: partOf(middle.x / across) + PARTS * partOf(middle.y / across),
    isBeside: [({ x }: Point) => x, ({ y }: Point) => y].some(
      (of) => outer.every((corner) => of(corner) <= 0) || outer.every((corner) => of(corner) >= across),
    ),
  }
}

const partOf = (share: number): number => Math.min(PARTS - 1, Math.max(0, Math.floor(share * PARTS)))
