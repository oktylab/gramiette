import type { Mesh } from './houseMesh'
import { MAP_SOURCES } from '@/config/map'
import { groundSquareOf } from './groundHeights'
import type { HouseAnswer, HouseOrder, HouseTile } from './houses.worker'
import { type Square, tileUrl } from './square'
import { tileStore } from './tileStore'

interface Asked {
  square: Square
  /** the address of the tiles with the houses */
  ways: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The houses of the map with the shade at their feet, made beside the page so that a finger never waits for them.
class HouseTiles {
  private worker: Worker | null = null
  private readonly waiting = new Map<number, (made: HouseAnswer['made']) => void>()
  private asked = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The whole tile as it looks from far.
  async load(asked: Asked): Promise<HouseTile | null> {
    const made = await this.ask(asked, null)
    return made && 'foot' in made ? made : null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  loadPart(asked: Asked, near: { part: number; level: number }): Promise<Mesh | null> {
    return this.ask(asked, near)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The tiles are loaded here, where the map loads its own, so that each comes only once.
  private async ask({ square, ways }: Asked, near: HouseOrder['near']): Promise<HouseAnswer['made']> {
    const [houses, ground] = await Promise.all([
      tileStore.load(tileUrl(ways, square)).catch(() => null),
      tileStore.load(tileUrl(MAP_SOURCES.ground, groundSquareOf(square))).catch(() => null),
    ])
    if (!houses || !ground) return null
    const id = ++this.asked
    return new Promise((resolve) => {
      this.waiting.set(id, resolve)
      const message: HouseOrder = { id, square, near, bytes: { ways: houses, ground } }
      this.open().postMessage(message, [houses, ground])
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private open(): Worker {
    if (this.worker) return this.worker
    this.worker = new Worker(new URL('./houses.worker.ts', import.meta.url), { type: 'module' })
    this.worker.onmessage = ({ data }: MessageEvent<HouseAnswer>) => {
      this.waiting.get(data.id)?.(data.made)
      this.waiting.delete(data.id)
    }
    return this.worker
  }
}

export const houseTiles = new HouseTiles()
