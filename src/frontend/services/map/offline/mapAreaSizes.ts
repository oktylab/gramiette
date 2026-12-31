import { MAP_AREA_GUESS, MAP_AREA_LIMITS, type MapLayerId } from '@/frontend/config/map/mapOffline'
import { tileAddress } from '@/frontend/services/map/tiles/mapTileFetch'
import { type MapArea, squaresOf } from '@/frontend/utils/map/mapArea'
import { placeIn } from '@/frontend/utils/map/mapSquare'
import { mapOffline } from './MapOffline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type MapSizes = Record<MapLayerId, number>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function mapAreaSizes(area: MapArea): Promise<MapSizes> {
  const sizes: MapSizes = { streets: 0, houses: 0, hills: 0 }
  const across = 2 ** MAP_AREA_GUESS.closer
  const blocks = squaresOf(area).filter((block) => !mapOffline.has(placeIn(block, 0.5, 0.5)))
  const left = blocks.flatMap((block) => [
    { layer: 'streets' as const, square: block, times: MAP_AREA_GUESS.streets },
    ...MAP_AREA_GUESS.houses.map(([right, down]) => ({
      layer: 'houses' as const,
      square: { z: block.z + MAP_AREA_GUESS.closer, x: block.x * across + right, y: block.y * across + down },
      times: across ** 2 / MAP_AREA_GUESS.houses.length,
    })),
  ])
  const ask = async (): Promise<void> => {
    for (let next = left.shift(); next; next = left.shift()) {
      const answer = await fetch(await tileAddress('ways', next.square), { method: 'HEAD' })
      if (answer.ok) sizes[next.layer] += Number(answer.headers.get('content-length')) * next.times
    }
  }
  await Promise.all(Array.from({ length: MAP_AREA_LIMITS.atOnce }, ask))
  sizes.hills = blocks.length * MAP_AREA_GUESS.hill
  const all = sizes.streets + sizes.houses + sizes.hills
  sizes.houses -= Math.max(0, all - MAP_AREA_LIMITS.bytes)
  return sizes
}
