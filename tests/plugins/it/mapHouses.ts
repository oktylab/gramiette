import { mapHouseTiles } from '@/frontend/services/map/houses/MapHouseTiles'
import { mapPackStore } from '@/frontend/services/map/tiles/MapPackStore'
import type { MapSquare } from '@/frontend/utils/map/mapSquare'
import { packOf } from '../builders/mapPlaces'
import { mapTile } from '../builders/mapTiles'
import { stubHeightPicture } from '../stubs/heightPicture'
import { stubHouseWorker } from '../stubs/houseWorker'
import { it as base } from './phoneMaps'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Buildings = Parameters<typeof mapTile>[0][string]

let column = 8000

const flat = (_east: number, _south: number): number => 100

const nextSquare = (): MapSquare => ({ z: 14, x: (column += 4), y: 8192 })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('worker', () => {
    Object.assign(mapHouseTiles, { workers: [] })
    return stubHouseWorker()
  })
  .extend(
    'kept',
    ({ phone: _phone }) =>
      async (buildings: Buildings, { ground = flat, square = nextSquare() } = {}) => {
        stubHeightPicture(ground)
        const under = { z: 12, x: Math.floor(square.x / 4), y: Math.floor(square.y / 4) }
        const zipped = new Blob([mapTile({ building: buildings })]).stream().pipeThrough(new CompressionStream('gzip'))
        const bytes = buildings.length ? await new Response(zipped).bytes() : new Uint8Array()
        await mapPackStore.write(packOf('ways', square), [{ square, bytes }])
        await mapPackStore.write(packOf('ground', under), [{ square: under, bytes: Uint8Array.of(1) }])
        return square
      },
  )
