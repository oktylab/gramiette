import { HOUSE_OUTLINE } from '@/frontend/config/houses/houseMesh'
import type { MapMeshSite, MapSite } from '@/frontend/utils/map/mapHeights'
import { type HouseBlock, cornersOf } from './houseBlocks'
import { HouseMesh } from './HouseMesh'
import type { HouseMade, HousePart } from './HousePile'
import { boxOf } from './houseOutline'
import { roofAt } from './houseRoof'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function meshOf(blocks: HouseBlock[], level: number, site: MapMeshSite): HouseMade {
  const mesh = new HouseMesh(site, level, cornersOf(blocks))
  for (const block of blocks) if (!block.isBeside) mesh.add(block)
  return mesh.pile.done()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function farMeshOf(blocks: HouseBlock[][], site: MapMeshSite): HouseMade & { parts: HousePart[] } {
  const mesh = new HouseMesh(site, 0, cornersOf(blocks.flat()))
  const parts = blocks.flatMap((here, part): HousePart[] => {
    const first = mesh.pile.count
    for (const block of here) if (!block.isBeside) mesh.add(block)
    const count = mesh.pile.count - first
    return count ? [{ part, first, count, box: partBox(here, site) }] : []
  })
  return { ...mesh.pile.done(), parts }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function partBox(blocks: HouseBlock[], { across, groundAt }: MapSite): HousePart['box'] {
  const box = { west: Infinity, east: -Infinity, north: Infinity, south: -Infinity, low: Infinity, high: -Infinity }
  for (const { rings, roof, middle } of blocks) {
    const ring = rings[0] ?? []
    const { west, east, north, south } = boxOf(ring)
    box.west = Math.min(box.west, west / across)
    box.east = Math.max(box.east, east / across)
    box.north = Math.min(box.north, north / across)
    box.south = Math.max(box.south, south / across)
    for (let i = 0; i < ring.length; i += HOUSE_OUTLINE.wallNumbers) {
      const [x, y] = [ring[i] ?? 0, ring[i + 1] ?? 0]
      box.low = Math.min(box.low, groundAt(x / across, y / across))
      box.high = Math.max(box.high, roofAt(roof, middle, x, y))
    }
  }
  return box
}
