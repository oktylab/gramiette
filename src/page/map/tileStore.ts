import { MAP_STORE } from '@/config/map'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The parts of the map that were seen, kept on the phone: a known way is there without a network, and nobody is asked
// for it twice. When there are too many, those kept longest go.
export class TileStore {
  private isTidying = false

  // The addresses of the tiles have the date they were made in them, which changes every week: a tile is known by its
  // place, so an older one still counts.
  readonly load = async (url: string, signal?: AbortSignal): Promise<ArrayBuffer> => {
    const store = await this.open()
    const known = await store?.match(keyOf(url))
    if (known) return known.arrayBuffer()
    const answer = await fetch(url, { signal })
    // the sea has no tile of its own
    if (answer.status === 404 || answer.status === 204) return new ArrayBuffer(0)
    if (!answer.ok) throw new Error(`map ${answer.status}`)
    if (store) void this.keep(store, url, answer.clone())
    return answer.arrayBuffer()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What changes under one address, such as the list of the tiles: from the network, and without one the last known.
  async newest(url: string): Promise<unknown> {
    const store = await this.open()
    try {
      const answer = await fetch(url)
      if (!answer.ok) throw new Error(`map ${answer.status}`)
      await store?.put(url, answer.clone())
      return await answer.json()
    } catch (error) {
      const known = await store?.match(url)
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
  private async keep(store: Cache, url: string, answer: Response): Promise<void> {
    try {
      await store.put(keyOf(url), answer)
      if (this.isTidying) return
      this.isTidying = true
      const keys = await store.keys()
      const tooMany =
        keys.length > MAP_STORE.tiles ? keys.slice(0, keys.length - MAP_STORE.tiles + MAP_STORE.dropped) : []
      await Promise.all(tooMany.map((key) => store.delete(key)))
    } catch {
      // the phone is full: the map goes on from the network
    } finally {
      this.isTidying = false
    }
  }
}

export const tileStore = new TileStore()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function keyOf(url: string): string {
  return url.replace(/\/planet\/[^/]+\//, '/planet/')
}
