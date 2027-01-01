import { HOUSE_WORK } from '@/frontend/config/houses/houseLook'
import { groundSquareOf } from '@/frontend/utils/map/mapHeights'
import { keyOf, type MapSquare } from '@/frontend/utils/map/mapSquare'
import { mapTileStore } from '@/frontend/services/map/tiles/MapTileStore'
import type { MapHouseOrder } from './MapHouseReader'
import type { MapHouseAnswer } from './mapHouses.worker'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapHouseWish {
  square: MapSquare
  near: MapHouseOrder['near']
  rank: () => number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Waiting extends MapHouseWish {
  key: string
  done: (made: MapHouseAnswer['made']) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapHouseWorker {
  private worker: Worker | null = null
  private readonly begun = new Map<number, { key: string; done: Waiting['done'] }>()
  private waiting: Waiting[] = []
  private readonly held = new Set<string>()
  private readonly loaded = new Map<string, MapHouseOrder['bytes']>()
  private readonly loading = new Map<string, Promise<MapHouseOrder['bytes']>>()
  private readonly left: string[] = []
  private asked = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async make(wish: MapHouseWish): Promise<MapHouseAnswer['made']> {
    const key = keyOf(wish.square)
    const bytes = this.held.has(key) ? null : await this.load(key, wish.square)
    if (!bytes && !this.held.has(key)) return null
    if (bytes && !this.held.has(key)) this.loaded.set(key, bytes)
    return new Promise((done) => {
      this.waiting.push({ ...wish, key, done })
      queueMicrotask(() => this.next())
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private start(): Worker {
    const worker = new Worker(new URL('./mapHouses.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<MapHouseAnswer>) => {
      const order = this.begun.get(data.id)
      this.begun.delete(data.id)
      if (order && !data.made) this.held.delete(order.key)
      this.next()
      order?.done(data.made)
    }
    worker.onerror = ({ message }) => {
      console.error(`The houses could not be made: ${message}`)
      worker.terminate()
      this.startAgain()
    }
    return worker
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private startAgain(): void {
    const lost = [...this.begun.values(), ...this.waiting]
    this.worker = null
    this.waiting = []
    this.left.length = 0
    for (const known of [this.begun, this.held, this.loaded]) known.clear()
    for (const { done } of lost) done(null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async load(key: string, square: MapSquare): Promise<MapHouseOrder['bytes']> {
    const loading = this.loading.get(key) ?? this.bytesOf(square)
    this.loading.set(key, loading)
    const bytes = await loading
    this.loading.delete(key)
    return bytes
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private next(): void {
    while (this.begun.size < HOUSE_WORK.begunAtOnce) {
      const wish = this.nearest()
      if (!wish) return
      this.begin(wish)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private nearest(): Waiting | null {
    const ranked = this.waiting.map((wish) => ({ wish, rank: wish.rank() }))
    let best: { wish: Waiting; rank: number } | null = null
    for (const { wish, rank } of ranked) {
      if (rank === null) wish.done(null)
      else if (!best || rank < best.rank) best = { wish, rank }
    }
    this.waiting = ranked.flatMap(({ wish, rank }) => (rank === null || wish === best?.wish ? [] : [wish]))
    for (const key of this.loaded.keys())
      if (key !== best?.wish.key && !this.waiting.some((wish) => wish.key === key)) this.loaded.delete(key)
    return best?.wish ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private begin({ key, done, ...wish }: Waiting): void {
    const isHeld = this.held.delete(key)
    if (mapTileStore.isGone('ways', wish.square)) {
      if (isHeld) this.left.push(key)
      return done(null)
    }
    const bytes = isHeld ? null : (this.loaded.get(key) ?? null)
    this.loaded.delete(key)
    if (!isHeld && !bytes) {
      void this.make(wish).then(done)
      return
    }
    this.held.add(key)
    const oldest = [...this.held].slice(0, -HOUSE_WORK.keptTiles)
    for (const old of oldest) this.held.delete(old)
    const dropped = [...this.left.splice(0), ...oldest]
    const id = ++this.asked
    this.begun.set(id, { key, done })
    const message: MapHouseOrder = { id, square: wish.square, near: wish.near, dropped, bytes }
    this.worker ??= this.start()
    this.worker.postMessage(message, bytes ? [bytes.ways, bytes.ground] : [])
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async bytesOf(square: MapSquare): Promise<MapHouseOrder['bytes']> {
    const [ways, ground] = await Promise.all([
      mapTileStore.load('ways', square).catch(() => null),
      mapTileStore.load('ground', groundSquareOf(square)).catch(() => null),
    ])
    return ways && ground ? { ways, ground } : null
  }
}
