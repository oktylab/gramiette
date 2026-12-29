import { MAP_STORE } from '@/config/map'
import { FAR_ZOOM, type MapSource } from '@/config/offlineMap'
import { fetchTile } from './fetchTile'
import { openMapCache } from './mapCache'
import { packWith } from '@/page/map/offline/area'
import { packStore } from '@/page/map/offline/PackStore'
import { unzipped } from '@/page/map/offline/slimTile'
import type { Square } from '@/page/map/square'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every tile the map draws. From far they come from the network and stay on the phone, the last ones seen. Closer they only
// come from what was downloaded: nothing is loaded while somebody walks.
class TileStore {
  private readonly coming = new Map<string, Promise<ArrayBuffer>>()
  private sinceTidied: number = MAP_STORE.dropped

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Fails where the place is not downloaded: the map then goes on with the view from far.
  async load(source: MapSource, square: Square): Promise<ArrayBuffer> {
    if (square.z <= FAR_ZOOM) return this.far(source, square)
    const key = packWith(source, square)
    const bytes = key && (await packStore.read(key, square))
    if (!bytes) throw new Error(NOT_DOWNLOADED)
    return source === 'ways' && bytes.length ? unzipped(bytes) : bytes.buffer
  }

  // Also where nothing is downloaded: somebody who looks for a place reads what it is called.
  readonly loadAnywhere = (source: MapSource, square: Square): Promise<ArrayBuffer> =>
    this.load(source, square).catch(() => this.far(source, square))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Erasing everything in the app takes it too: it shows where somebody was.
  async forget(): Promise<void> {
    if (!('caches' in globalThis)) return
    await caches.delete(MAP_STORE.name)
    await caches.delete(MAP_STORE.before)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One that was asked for is always loaded to its end, even when the map has moved on, so that it is there on the way back.
  // Each time a copy, because the map gives its own away.
  private async far(source: MapSource, square: Square): Promise<ArrayBuffer> {
    const key = `https://map/${source}/${square.z}/${square.x}/${square.y}`
    const coming = this.coming.get(key) ?? this.kept(source, square, key).finally(() => this.coming.delete(key))
    this.coming.set(key, coming)
    return (await coming).slice(0)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async kept(source: MapSource, square: Square, key: string): Promise<ArrayBuffer> {
    const store = await openMapCache()
    const known = await store?.match(key)
    if (known) return known.arrayBuffer()
    const { bytes } = await fetchTile(source, square)
    if (store) void this.keep(store, key, bytes)
    return bytes
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async keep(store: Cache, key: string, bytes: ArrayBuffer): Promise<void> {
    try {
      await store.put(key, new Response(bytes.slice(0)))
      // going through all of them takes long, so it is done seldom
      this.sinceTidied++
      if (this.sinceTidied < MAP_STORE.dropped) return
      this.sinceTidied = 0
      await caches.delete(MAP_STORE.before)
      const keys = await store.keys()
      await Promise.all(keys.slice(0, Math.max(0, keys.length - MAP_STORE.tiles)).map((old) => store.delete(old)))
    } catch {
      // the phone is full: the map goes on from the network
    }
  }
}

// The library hands an error on as its words alone.
export const NOT_DOWNLOADED = 'this place is not downloaded'

export const tileStore = new TileStore()
