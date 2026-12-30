import { AREA_LIMITS, MAP_LAYER_IDS, MAP_LAYERS, type MapLayerId } from '@/config/offlineMap'
import { fetchTile } from '@/page/atlas/tiles/fetchTile'
import type { PackPlan } from '@/page/atlas/tiles/packs'
import { type PackedTile, packStore } from '@/page/atlas/tiles/PackStore'
import { slimTile, zipped } from '@/page/atlas/tiles/slimTile'
import type { Square } from '@/page/atlas/tiles/square'
import { isWithinLimits } from './area'
import { inTurns } from './inTurns'

export interface LayerProgress {
  share: number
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
      this.end.signal.throwIfAborted()
      this.kept(plan.key, size)
    }
    this.tell()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
