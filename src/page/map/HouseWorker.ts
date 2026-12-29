import { groundSquareOf } from './groundHeights'
import type { HouseAnswer, HouseOrder } from './houses.worker'
import type { Square } from './square'
import { tileStore } from './tiles/tileStore'

// Orders that lie with the worker: the one it makes, and the next, so that it never waits for the page.
const BEGUN = 2
// Tiles that stay read in one worker, for the parts of them that are asked for next. One of a dense town takes 5 MB.
const KEPT = 5

export interface Wish {
  square: Square
  near: HouseOrder['near']
  /** the least is made first; null once nobody wants it any longer */
  rank: () => number | null
}

interface Waiting extends Wish {
  key: string
  done: (made: HouseAnswer['made']) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One worker that makes houses, and what waits for it. What is wanted changes with every move of a finger, so the next one
// is chosen only when its turn comes.
export class HouseWorker {
  private readonly worker = new Worker(new URL('./houses.worker.ts', import.meta.url), { type: 'module' })
  private readonly begun = new Map<number, { key: string; done: Waiting['done'] }>()
  private waiting: Waiting[] = []
  // The tiles that the worker has read, the last one used at the end.
  private readonly held = new Set<string>()
  // The bytes of those it has not, as long as something waits for them.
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
  // Null when it could not be made, or when nobody wanted it any longer.
  async make(wish: Wish): Promise<HouseAnswer['made']> {
    const key = keyOf(wish.square)
    const bytes = this.held.has(key) ? null : await this.load(key, wish.square)
    if (!bytes && !this.held.has(key)) return null
    if (bytes && !this.held.has(key)) this.loaded.set(key, bytes)
    return new Promise((done) => {
      this.waiting.push({ ...wish, key, done })
      // all that one picture of the map asks for is there before the first is chosen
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
      // the worker let it go while this one waited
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
// The tiles are loaded on the page, where the map loads its own, so that each comes only once.
async function bytesOf(square: Square): Promise<HouseOrder['bytes']> {
  const [ways, ground] = await Promise.all([
    tileStore.load('ways', square).catch(() => null),
    tileStore.load('ground', groundSquareOf(square)).catch(() => null),
  ])
  return ways && ground ? { ways, ground } : null
}
