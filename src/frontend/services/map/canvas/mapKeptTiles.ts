import { addProtocol } from 'maplibre-gl'
import { MAP_STORE } from '@/frontend/config/map/map'
import { MAP_STYLE } from '@/frontend/config/map/mapLook'
import { mapTileStore } from '@/frontend/services/map/tiles/MapTileStore'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function noteError({ error }: { error: { message: string } }): void {
  if (!error.message.includes(MAP_STORE.notDownloaded)) console.error(error.message)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function addKeptTiles(): void {
  addProtocol(MAP_STYLE.keptTiles, async ({ url }) => {
    const [source, z, x, y] = url.slice(MAP_STYLE.keptTiles.length + 3).split('/')
    if (source !== 'ways' && source !== 'ground') throw new Error(`no tiles called ${source}`)
    return { data: await mapTileStore.load(source, { z: Number(z), x: Number(x), y: Number(y) }) }
  })
}
