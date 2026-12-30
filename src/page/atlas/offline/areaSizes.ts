import { AREA_GUESS, AREA_LIMITS, type MapLayerId } from '@/config/offlineMap'
import { tileAddress } from '@/page/atlas/tiles/fetchTile'
import { placeIn } from '@/page/atlas/tiles/square'
import { type Area, blocksOf } from './area'
import { inTurns } from './inTurns'
import { offlineMaps } from './OfflineMaps'
import { Remembered } from './Remembered'

const CLOSER = 2

const ACROSS = 2 ** CLOSER

export type Sizes = Record<MapLayerId, number>

async function guessSizes(area: Area): Promise<Sizes> {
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
  sizes.houses -= Math.max(0, all - AREA_LIMITS.bytes)
  return sizes
}

export const areaSizes = new Remembered(guessSizes, ({ id }) =>
  [
    id,
    ...offlineMaps
      .now()
      .maps.filter(({ isWhole }) => isWhole)
      .map((map) => map.id),
  ].join(),
)
