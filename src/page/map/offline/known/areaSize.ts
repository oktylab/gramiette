import { AREA_GUESS, AREA_LIMITS, type MapLayerId } from '@/config/offlineMap'
import { tileAddress } from '@/page/map/tiles/tileAddress'
import { type Area, blocksOf } from '@/page/map/offline/area'
import { placeIn } from '@/page/map/square'
import { inTurns } from '@/page/map/offline/inTurns'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'

// The tiles with the houses are so much closer than a square, and so many lie across one.
const CLOSER = 2
const ACROSS = 2 ** CLOSER

export type Sizes = Record<MapLayerId, number>

// About how many bytes a place still needs, without what lies in another one that is there already. Only the sizes of a few tiles are asked for.
export async function guessSizes(area: Area): Promise<Sizes> {
  const sizes: Sizes = { streets: 0, houses: 0, hills: 0 }
  const blocks = blocksOf(area).filter((block) => !offlineMaps.has(placeIn(block, 0.5, 0.5)))
  const asked = blocks.flatMap((block) => [
    { layer: 'streets' as const, square: block, times: AREA_GUESS.streets },
    ...AREA_GUESS.houses.map(([right, down]) => ({
      layer: 'houses' as const,
      square: { z: block.z + CLOSER, x: block.x * ACROSS + right, y: block.y * ACROSS + down },
      times: ACROSS ** 2 / AREA_GUESS.houses.length,
    })),
  ])
  await inTurns(asked, AREA_LIMITS.atOnce, async ({ layer, square, times }) => {
    const answer = await fetch(await tileAddress('ways', square), { method: 'HEAD' })
    if (answer.ok) sizes[layer] += Number(answer.headers.get('content-length')) * times
  })
  sizes.hills = blocks.length * AREA_GUESS.hill
  const all = sizes.streets + sizes.houses + sizes.hills
  // the houses at the edge are left out where it would be more than is allowed
  sizes.houses -= Math.max(0, all - AREA_LIMITS.bytes)
  return sizes
}
