import { MAP_AREA, MAP_AREA_LIMITS, MAP_LAYER_IDS, MAP_LAYERS, type MapLayerId } from '@/frontend/config/map/mapOffline'
import type { MapAreaProgress, MapLayerProgress } from '@/frontend/schemas/map/mapOffline'
import { fetchTile } from '@/frontend/services/map/tiles/mapTileFetch'
import type { MapPackPlan } from '@/frontend/utils/map/mapPacks'
import { type MapPackedTile, mapPackStore } from '@/frontend/services/map/tiles/MapPackStore'
import { zipped } from '@/frontend/services/map/tiles/mapBytes'
import type { MapSquare } from '@/frontend/utils/map/mapSquare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Job {
  plan: MapPackPlan
  square: MapSquare
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Going {
  jobs: Job[]
  all: number
  far: number
  done: number
  bytes: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapAreaLoad {
  private readonly layers: Record<MapLayerId, Going>
  private readonly came = new Map<string, MapPackedTile[]>()
  private readonly end = new AbortController()
  private readonly kept: (key: string, size: number) => void
  private readonly step: (progress: MapAreaProgress) => void
  private tiles = 0
  private isFull = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(
    plans: MapPackPlan[],
    known: Set<string>,
    kept: (key: string, size: number) => void,
    step: (progress: MapAreaProgress) => void,
  ) {
    this.kept = kept
    this.step = step
    const going = (layer: MapLayerId): Going => {
      const mine = plans.filter((plan) => plan.layer === layer)
      const jobs = mine
        .filter(({ key }) => !known.has(key))
        .flatMap((plan) => plan.tiles.map((square) => ({ plan, square })))
      const all = mine.reduce((sum, { tiles }) => sum + tiles.length, 0)
      const far = mine.reduce((sum, { root, tiles }) => sum + (root < MAP_AREA.zoom ? tiles.length : 0), 0)
      return { jobs, all, far, done: all - jobs.length, bytes: 0 }
    }
    this.layers = { streets: going('streets'), houses: going('houses'), hills: going('hills') }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async run(): Promise<void> {
    this.tell()
    const work = async (): Promise<void> => {
      for (let job = this.next(); job; job = this.next()) await this.load(job)
    }
    try {
      await Promise.all(Array.from({ length: MAP_AREA_LIMITS.atOnce }, work))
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
    if (!this.isFull && (this.tiles >= MAP_AREA_LIMITS.tiles || bytes >= MAP_AREA_LIMITS.bytes)) this.leaveTheRest()
    const [first] = MAP_LAYER_IDS.map((layer) => this.layers[layer])
      .filter(({ jobs }) => jobs.length)
      .toSorted((a, b) => this.blocksOf(a) - this.blocksOf(b))
    this.tiles++
    return first?.jobs.shift()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private blocksOf({ done, all, far }: Going): number {
    return (done - far) / Math.max(1, all - far)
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
    tiles.push({ square, bytes: source === 'ways' && tile.length ? await this.slim(tile) : tile })
    const going = this.layers[plan.layer]
    going.done++
    going.bytes += weight
    if (tiles.length === plan.tiles.length) {
      this.came.delete(plan.key)
      const size = await mapPackStore.write(plan.key, tiles)
      this.end.signal.throwIfAborted()
      this.kept(plan.key, size)
    }
    this.tell()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async slim(tile: Uint8Array): Promise<Uint8Array> {
    const { mapSlimTile } = await import('@/frontend/services/map/tiles/mapSlimTile')
    return zipped(mapSlimTile(tile))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async patiently<Answer>(ask: () => Promise<Answer>): Promise<Answer> {
    for (let tried = 1; ; tried++) {
      try {
        return await ask()
      } catch (error) {
        if (this.end.signal.aborted || tried >= MAP_AREA_LIMITS.tries) throw error
        await new Promise((resolve) => setTimeout(resolve, MAP_AREA_LIMITS.waitMs * 2 ** (tried - 1)))
      }
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tell(): void {
    const of = (layer: MapLayerId): MapLayerProgress => {
      const { done, all, bytes } = this.layers[layer]
      return { share: all ? done / all : 1, bytes }
    }
    this.step({ streets: of('streets'), houses: of('houses'), hills: of('hills') })
  }
}
