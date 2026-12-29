import { MAP_STORE } from '@/config/map'

const WRITTEN_AT = 'x-written-at'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The parts of the map that were seen, kept on the phone: a known way is there without a network, and nobody is asked
// for it twice. When there are too many, those kept longest go.
class TileStore {
  private readonly coming = new Map<string, Promise<ArrayBuffer>>()
  private sinceTidied: number = MAP_STORE.dropped

  // The addresses of the tiles have the date they were made in them, which changes every week: a tile is known by its
  // place, so an older one still counts. One that was asked for is always loaded to its end, even when the map has moved
  // on, so that it is there on the way back. Each time a copy, because the map gives its own away.
  readonly load = async (url: string): Promise<ArrayBuffer> => {
    const key = keyOf(url)
    const coming = this.coming.get(key) ?? this.fetched(url, key).finally(() => this.coming.delete(key))
    this.coming.set(key, coming)
    return (await coming).slice(0)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What changes under one address, such as the list of the tiles: the known one for a while, then the one from the
  // network, and without a network the last known.
  async newest(url: string): Promise<unknown> {
    const store = await this.open()
    const known = await store?.match(url)
    const age = Date.now() - Number(known?.headers.get(WRITTEN_AT) ?? 0)
    if (known && age < MAP_STORE.listMs) return known.json()
    try {
      const answer = await fetch(url)
      if (!answer.ok) throw new Error(`map ${answer.status}`)
      const text = await answer.text()
      await store?.put(url, new Response(text, { headers: { [WRITTEN_AT]: String(Date.now()) } }))
      return JSON.parse(text)
    } catch (error) {
      if (!known) throw error
      return known.json()
    }
  }

  // Erasing everything in the app takes it too: it shows where somebody was.
  readonly forget = async (): Promise<void> => {
    if ('caches' in globalThis) await caches.delete(MAP_STORE.name)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Null where a browser keeps nothing, as in a private window.
  private async open(): Promise<Cache | null> {
    if (!('caches' in globalThis)) return null
    return caches.open(MAP_STORE.name).catch(() => null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async fetched(url: string, key: string): Promise<ArrayBuffer> {
    const store = await this.open()
    const known = await store?.match(key)
    if (known) return known.arrayBuffer()
    const answer = await fetch(url)
    // the sea has no tile of its own
    if (answer.status === 404 || answer.status === 204) return new ArrayBuffer(0)
    if (!answer.ok) throw new Error(`map ${answer.status}`)
    const bytes = await answer.arrayBuffer()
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
      const keys = await store.keys()
      await Promise.all(keys.slice(0, Math.max(0, keys.length - MAP_STORE.tiles)).map((old) => store.delete(old)))
    } catch {
      // the phone is full: the map goes on from the network
    }
  }
}

export const tileStore = new TileStore()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function keyOf(url: string): string {
  return url.replace(/\/planet\/[^/]+\//, '/planet/')
}
