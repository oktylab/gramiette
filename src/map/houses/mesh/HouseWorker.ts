import { groundSquareOf } from '@/page/atlas/along/groundHeights'
import type { Square } from '@/page/atlas/tiles/square'
import { tileStore } from '@/page/atlas/tiles/tileStore'
import type { HouseAnswer, HouseOrder } from './houses.worker'

const BEGUN = 2

const KEPT = 5

export interface Wish {
  square: Square
  near: HouseOrder['near']
  rank: () => number | null
}

interface Waiting extends Wish {
  key: string
  done: (made: HouseAnswer['made']) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class HouseWorker {
  private readonly worker = new Worker(new URL('./houses.worker.ts', import.meta.url), { type: 'module' })
  private readonly begun = new Map<number, { key: string; done: Waiting['done'] }>()
  private waiting: Waiting[] = []
  private readonly held = new Set<string>()
  private readonly loaded = new Map<string, HouseOrder['bytes']>()
  private readonly loading = new Map<string, Promise<HouseOrder['bytes']>>()
  private asked = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor() {
    this.worker.onmessage = ({ data }: MessageEvent<HouseAnswer>) => {
      const order = this.begun.get(data.id)
      this.begun.delete(data.id)
      if (order && !data.made) this.held.delete(order.key)
      this.next()
      order?.done(data.made)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async make(wish: Wish): Promise<HouseAnswer['made']> {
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
  private async load(key: string, square: Square): Promise<HouseOrder['bytes']> {
    const loading = this.loading.get(key) ?? bytesOf(square)
    this.loading.set(key, loading)
    const bytes = await loading
    this.loading.delete(key)
    return bytes
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private next(): void {
    while (this.begun.size < BEGUN) {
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
    const bytes = isHeld ? null : (this.loaded.get(key) ?? null)
    this.loaded.delete(key)
    if (!isHeld && !bytes) {
      void this.make(wish).then(done)
      return
    }
    this.held.add(key)
    const dropped = [...this.held].slice(0, -KEPT)
    for (const old of dropped) this.held.delete(old)
    const id = ++this.asked
    this.begun.set(id, { key, done })
    const message: HouseOrder = { id, square: wish.square, near: wish.near, dropped, bytes }
    this.worker.postMessage(message, bytes ? [bytes.ways, bytes.ground] : [])
  }
}

const keyOf = ({ x, y }: Square): string => `${x}/${y}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function bytesOf(square: Square): Promise<HouseOrder['bytes']> {
  const [ways, ground] = await Promise.all([
    tileStore.load('ways', square).catch(() => null),
    tileStore.load('ground', groundSquareOf(square)).catch(() => null),
  ])
  return ways && ground ? { ways, ground } : null
}
