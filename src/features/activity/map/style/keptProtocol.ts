import { addProtocol } from 'maplibre-gl'
import type { MapSource } from '@/config/offlineMap'
import { tileStore } from '@/page/map/tiles/tileStore'
import { KEPT } from './mapStyle'

const SOURCES: Record<string, MapSource> = { ways: 'ways', ground: 'ground' }

// The library asks for its tiles by addresses of ours, and gets them from the phone.
export function addKeptTiles(): void {
  addProtocol(KEPT, async ({ url }) => {
    const [name = '', z, x, y] = url.slice(KEPT.length + 3).split('/')
    const source = SOURCES[name]
    if (!source) throw new Error(`no tiles called ${name}`)
    return { data: await tileStore.load(source, { z: Number(z), x: Number(x), y: Number(y) }) }
  })
}
