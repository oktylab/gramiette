import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { HOUSE_MESH, HOUSE_OUTLINE } from '@/frontend/config/houses/houseMesh'
import type { MapSite } from '@/frontend/utils/map/mapHeights'
import type { House } from './houseGroups'
import { areaOf, cleaned, wallsOf } from './houseOutline'
import type { HouseRoof } from './houseRoof'
import { HouseRoofs } from './HouseRoofs'
import { houseTints } from './houseTints'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface HouseBlock {
  rings: number[][]
  middle: UiPoint
  top: number
  roof: HouseRoof
  wide: number
  part: number
  tint: number
  isBeside: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function blocksIn(houses: House[], site: MapSite): HouseBlock[][] {
  const roofs = new HouseRoofs(site)
  const blocks = houses.flatMap((house) => blockOf(house, site.across, roofs) ?? [])
  const tints = houseTints(blocks, site.across)
  const parts = Array.from({ length: HOUSE_MESH.partsAcross * HOUSE_MESH.partsAcross }, (): HouseBlock[] => [])
  for (const [i, block] of blocks.entries()) {
    block.tint = tints[i] ?? 0
    parts[block.part]?.push(block)
  }
  return parts
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function cornersOf(blocks: HouseBlock[]): number {
  let corners = 0
  for (const { rings } of blocks) for (const ring of rings) corners += ring.length / HOUSE_OUTLINE.wallNumbers
  return corners
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function blockOf({ rings, top }: House, across: number, roofs: HouseRoofs): HouseBlock | null {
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
  for (const ring of walls) for (let i = 4; i < ring.length; i += HOUSE_OUTLINE.wallNumbers) long += ring[i] ?? 0
  const middle = middleOf(outer)
  return {
    rings: walls,
    middle,
    top,
    roof: roofs.roofOf({ rings: walls, middle, top }),
    wide: (2 * area) / long,
    part: partOf(middle.x / across) + HOUSE_MESH.partsAcross * partOf(middle.y / across),
    tint: 0,
    isBeside: isOutside(outer, across),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function middleOf(ring: number[]): UiPoint {
  let [x, y] = [0, 0]
  for (let i = 0; i < ring.length; i += HOUSE_OUTLINE.wallNumbers) {
    x += ring[i] ?? 0
    y += ring[i + 1] ?? 0
  }
  const corners = ring.length / HOUSE_OUTLINE.wallNumbers
  return { x: x / corners, y: y / corners }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOutside(ring: number[], across: number): boolean {
  let [isWest, isEast, isNorth, isSouth] = [true, true, true, true]
  for (let i = 0; i < ring.length; i += HOUSE_OUTLINE.wallNumbers) {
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
const partOf = (share: number): number =>
  Math.min(HOUSE_MESH.partsAcross - 1, Math.max(0, Math.floor(share * HOUSE_MESH.partsAcross)))
