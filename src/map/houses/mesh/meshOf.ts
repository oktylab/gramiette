import type { Site } from '@/page/atlas/along/groundHeights'
import { type Block, cornersOf } from './blocks'
import { HouseMesh } from './HouseMesh'
import type { Mesh, Part } from './MeshPile'
import type { MeshSite } from './written'
import { WALL } from './outline'
import { roofAt } from './roof'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function meshOf(blocks: Block[], level: number, site: MeshSite): Mesh {
  const mesh = new HouseMesh(site, level, cornersOf(blocks))
  for (const block of blocks) if (!block.isBeside) mesh.add(block)
  return mesh.pile.done()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function farMeshOf(blocks: Block[][], site: MeshSite): Mesh & { parts: Part[] } {
  const mesh = new HouseMesh(site, 0, cornersOf(blocks.flat()))
  const parts = blocks.flatMap((here, part): Part[] => {
    const first = mesh.pile.count
    for (const block of here) if (!block.isBeside) mesh.add(block)
    const count = mesh.pile.count - first
    return count ? [{ part, first, count, box: boxOf(here, site) }] : []
  })
  return { ...mesh.pile.done(), parts }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function boxOf(blocks: Block[], { across, groundAt }: Site): Part['box'] {
  const box = { west: Infinity, east: -Infinity, north: Infinity, south: -Infinity, low: Infinity, high: -Infinity }
  for (const { rings, roof, middle } of blocks)
    for (let i = 0; i < (rings[0]?.length ?? 0); i += WALL) {
      const [cornerX, cornerY] = [rings[0]?.[i] ?? 0, rings[0]?.[i + 1] ?? 0]
      const [x, y] = [cornerX / across, cornerY / across]
      box.west = Math.min(box.west, x)
      box.east = Math.max(box.east, x)
      box.north = Math.min(box.north, y)
      box.south = Math.max(box.south, y)
      box.low = Math.min(box.low, groundAt(x, y))
      box.high = Math.max(box.high, roofAt(roof, middle, cornerX, cornerY))
    }
  return box
}
