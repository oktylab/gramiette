import type { Site } from '@/page/map/groundHeights'
import type { House } from '@/page/map/houses'
import { areaOf, cleaned, type Point, WALL, wallsOf } from './outline'
import { type Roof, Roofs } from './roof'
import { tintsOf } from '@/page/map/tints'

// A tile is drawn in this many parts each way, so that only those in sight cost anything.
const PARTS = 8

// A house that is ready to be built, in metres from the first corner of its tile.
export interface Block {
  /** the walls around it, then those of its yards */
  rings: number[][]
  middle: Point
  /** metres above its own ground */
  top: number
  roof: Roof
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
// The houses of a tile, by the part of it they are in.
export function blocksOf(houses: House[], site: Site): Block[][] {
  const roofs = new Roofs(site)
  const blocks = houses.flatMap((house) => blockOf(house, site.across, roofs) ?? [])
  const tints = tintsOf(blocks, site.across)
  const parts = Array.from({ length: PARTS * PARTS }, (): Block[] => [])
  for (const [i, block] of blocks.entries()) {
    block.tint = tints[i] ?? 0
    parts[block.part]?.push(block)
  }
  return parts
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function blockOf({ rings, top }: House, across: number, roofs: Roofs): Block | null {
  let [area, long] = [0, 0]
  const walls: number[][] = []
  for (const ring of rings) {
    const outline = cleaned(ring.map((share) => share * across))
    if (outline.length <= 4) continue
    const inside = areaOf(outline)
    // the outer one runs one way and the yards the other
    const isRight = inside > 0 === !walls.length
    area += isRight ? inside : -inside
    walls.push(wallsOf(outline, !isRight, across))
  }
  const [outer] = walls
  if (!outer) return null
  for (const ring of walls) for (let i = 4; i < ring.length; i += WALL) long += ring[i] ?? 0
  const middle = middleOf(outer)
  return {
    rings: walls,
    middle,
    top,
    roof: roofs.roofOf({ rings: walls, middle, top }),
    wide: (2 * area) / long,
    part: partOf(middle.x / across) + PARTS * partOf(middle.y / across),
    tint: 0,
    isBeside: isOutside(outer, across),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function middleOf(ring: number[]): Point {
  let [x, y] = [0, 0]
  for (let i = 0; i < ring.length; i += WALL) {
    x += ring[i] ?? 0
    y += ring[i + 1] ?? 0
  }
  const corners = ring.length / WALL
  return { x: x / corners, y: y / corners }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOutside(ring: number[], across: number): boolean {
  let [isWest, isEast, isNorth, isSouth] = [true, true, true, true]
  for (let i = 0; i < ring.length; i += WALL) {
    const [x, y] = [ring[i] ?? 0, ring[i + 1] ?? 0]
    isWest &&= x <= 0
    isEast &&= x >= across
    isNorth &&= y <= 0
    isSouth &&= y >= across
  }
  return isWest || isEast || isNorth || isSouth
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How many corners the walls of all of them have.
export function cornersOf(blocks: Block[]): number {
  let corners = 0
  for (const { rings } of blocks) for (const ring of rings) corners += ring.length / WALL
  return corners
}

const partOf = (share: number): number => Math.min(PARTS - 1, Math.max(0, Math.floor(share * PARTS)))
