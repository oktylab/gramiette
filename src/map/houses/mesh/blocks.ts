import type { Site } from '@/page/atlas/along/groundHeights'
import type { House } from './housesOf'
import { areaOf, cleaned, type Point, WALL, wallsOf } from './outline'
import type { Roof } from './roof'
import { Roofs } from './Roofs'
import { tintsOf } from './tints'

const PARTS = 8

export interface Block {
  rings: number[][]
  middle: Point
  top: number
  roof: Roof
  wide: number
  part: number
  tint: number
  isBeside: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function cornersOf(blocks: Block[]): number {
  let corners = 0
  for (const { rings } of blocks) for (const ring of rings) corners += ring.length / WALL
  return corners
}

const partOf = (share: number): number => Math.min(PARTS - 1, Math.max(0, Math.floor(share * PARTS)))
