import { MAP_STORE } from '@/config/map'
import { FAR_ZOOM, type MapSource } from '@/config/offlineMap'
import { fetchTile, openMapCache } from './fetchTile'
import { packWith } from './packs'
import { packStore } from './PackStore'
import { unzipped } from './slimTile'
import type { Square } from './square'

export const NOT_DOWNLOADED = 'this place is not downloaded'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class TileStore {
  private readonly coming = new Map<string, Promise<ArrayBuffer>>()
  private sinceTidied: number = MAP_STORE.dropped

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async load(source: MapSource, square: Square): Promise<ArrayBuffer> {
    if (square.z <= FAR_ZOOM) return this.far(source, square)
    const key = packWith(source, square)
    const bytes = key && (await packStore.read(key, square))
    if (!bytes) throw new Error(NOT_DOWNLOADED)
    return source === 'ways' && bytes.length ? unzipped(bytes) : bytes.buffer
  }

  readonly loadAnywhere = (source: MapSource, square: Square): Promise<ArrayBuffer> =>
    this.load(source, square).catch(() => this.far(source, square))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async forget(): Promise<void> {
    if (!('caches' in globalThis)) return
    await caches.delete(MAP_STORE.name)
    await caches.delete(MAP_STORE.before)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
      this.sinceTidied++
      if (this.sinceTidied < MAP_STORE.dropped) return
      this.sinceTidied = 0
      await caches.delete(MAP_STORE.before)
      const keys = await store.keys()
      await Promise.all(keys.slice(0, Math.max(0, keys.length - MAP_STORE.tiles)).map((old) => store.delete(old)))
    } catch {}
  }
}

export const tileStore = new TileStore()
