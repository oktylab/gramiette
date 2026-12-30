import { addProtocol } from 'maplibre-gl'
import type { MapSource } from '@/config/offlineMap'
import { NOT_DOWNLOADED, tileStore } from '@/page/atlas/tiles/tileStore'
import { KEPT } from './expressions'

const SOURCES: Record<string, MapSource> = { ways: 'ways', ground: 'ground' }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function noteError({ error }: { error: { message: string } }): void {
  if (!error.message.includes(NOT_DOWNLOADED)) console.error(error.message)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function addKeptTiles(): void {
  addProtocol(KEPT, async ({ url }) => {
    const [name = '', z, x, y] = url.slice(KEPT.length + 3).split('/')
    const source = SOURCES[name]
    if (!source) throw new Error(`no tiles called ${name}`)
    return { data: await tileStore.load(source, { z: Number(z), x: Number(x), y: Number(y) }) }
  })
}
