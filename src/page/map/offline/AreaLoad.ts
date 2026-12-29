import { AREA_LIMITS, MAP_LAYER_IDS, MAP_LAYERS, type MapLayerId } from '@/config/offlineMap'
import { fetchTile } from '@/page/map/tiles/fetchTile'
import type { Square } from '@/page/map/square'
import { isWithinLimits, type PackPlan } from './area'
import { inTurns } from './inTurns'
import { type PackedTile, packStore } from './PackStore'
import { slimTile, zipped } from './slimTile'

export interface LayerProgress {
  /** of its tiles, 0 to 1 */
  share: number
  /** over the network, since the start */
  bytes: number
}
export type AreaProgress = Record<MapLayerId, LayerProgress>

interface Job {
  plan: PackPlan
  square: Square
}
interface Going {
  jobs: Job[]
  all: number
  done: number
  bytes: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One download of a place: every layer at the same time, a few tiles at once, and a file on the phone for each pack that is
// complete.
export class AreaLoad {
  private readonly layers: Record<MapLayerId, Going>
  private readonly came = new Map<string, PackedTile[]>()
  private readonly end = new AbortController()
  private readonly kept: (key: string, size: number) => void
  private readonly step: (progress: AreaProgress) => void
  private tiles = 0
  private isFull = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(
    plans: PackPlan[],
    known: Set<string>,
    kept: (key: string, size: number) => void,
    step: (progress: AreaProgress) => void,
  ) {
    this.kept = kept
    this.step = step
    const going = (layer: MapLayerId): Going => {
      const mine = plans.filter((plan) => plan.layer === layer)
      const jobs = mine
        .filter(({ key }) => !known.has(key))
        .flatMap((plan) => plan.tiles.map((square) => ({ plan, square })))
      const all = mine.reduce((sum, { tiles }) => sum + tiles.length, 0)
      return { jobs, all, done: all - jobs.length, bytes: 0 }
    }
    this.layers = { streets: going('streets'), houses: going('houses'), hills: going('hills') }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Until all is there. Fails when the network does, or when it is stopped; what is complete stays.
  async run(): Promise<void> {
    this.tell()
    const hands = Array.from({ length: AREA_LIMITS.atOnce }, (_, i) => i)
    try {
      await inTurns(hands, AREA_LIMITS.atOnce, async () => {
        for (let job = this.next(); job; job = this.next()) await this.load(job)
      })
    } catch (error) {
      this.end.abort()
      throw error
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stop(): void {
    this.end.abort()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // From the layer that is furthest behind, so that all of them come to their end together.
  private next(): Job | undefined {
    this.end.signal.throwIfAborted()
    const bytes = MAP_LAYER_IDS.reduce((sum, layer) => sum + this.layers[layer].bytes, 0)
    if (!this.isFull && !isWithinLimits(this.tiles, bytes)) this.leaveTheRest()
    const [first] = MAP_LAYER_IDS.map((layer) => this.layers[layer])
      .filter(({ jobs }) => jobs.length)
      .toSorted((a, b) => a.done / a.all - b.done / b.all)
    this.tiles++
    return first?.jobs.shift()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // As much as the service allows was loaded: what was begun is brought to its end, and the edge is left out.
  private leaveTheRest(): void {
    this.isFull = true
    for (const layer of MAP_LAYER_IDS) {
      const going = this.layers[layer]
      const begun = going.jobs.filter(({ plan }) => this.came.has(plan.key))
      going.all -= going.jobs.length - begun.length
      going.jobs = begun
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async load({ plan, square }: Job): Promise<void> {
    const tiles = this.came.get(plan.key) ?? []
    this.came.set(plan.key, tiles)
    const { source } = MAP_LAYERS[plan.layer]
    const { bytes, weight } = await this.patiently(() => fetchTile(source, square, this.end.signal))
    const tile = new Uint8Array(bytes)
    tiles.push({ square, bytes: source === 'ways' && tile.length ? await zipped(slimTile(tile)) : tile })
    const going = this.layers[plan.layer]
    going.done++
    going.bytes += weight
    if (tiles.length === plan.tiles.length) {
      this.came.delete(plan.key)
      const size = await packStore.write(plan.key, tiles)
      // deleted in between
      this.end.signal.throwIfAborted()
      this.kept(plan.key, size)
    }
    this.tell()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A tile that does not come is asked for again, each time a little later.
  private async patiently<Answer>(ask: () => Promise<Answer>): Promise<Answer> {
    for (let tried = 1; ; tried++) {
      try {
        return await ask()
      } catch (error) {
        if (this.end.signal.aborted || tried >= AREA_LIMITS.tries) throw error
        await new Promise((resolve) => setTimeout(resolve, AREA_LIMITS.waitMs * 2 ** (tried - 1)))
      }
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tell(): void {
    const of = (layer: MapLayerId): LayerProgress => {
      const { done, all, bytes } = this.layers[layer]
      return { share: all ? done / all : 1, bytes }
    }
    this.step({ streets: of('streets'), houses: of('houses'), hills: of('hills') })
  }
}
