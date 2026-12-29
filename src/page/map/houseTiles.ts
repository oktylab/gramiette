import type { Mesh } from './houseMesh'
import type { HouseTile } from './houses.worker'
import { HouseWorker, type Wish } from './HouseWorker'
import type { Square } from './square'

// The page, the map's own workers and the graphics chip need the rest of the phone.
const WORKERS = { least: 2, most: 4, ofCores: 0.5 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The houses of the map with the shade at their feet, made beside the page so that a finger never waits for them.
class HouseTiles {
  private workers: HouseWorker[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The whole tile as it looks from far.
  async load(square: Square, rank: Wish['rank']): Promise<HouseTile | null> {
    const made = await this.workerOf(square)?.make({ square, near: null, rank })
    return made && 'foot' in made ? made : null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async loadPart(square: Square, near: { part: number; level: number }, rank: Wish['rank']): Promise<Mesh | null> {
    return (await this.workerOf(square)?.make({ square, near, rank })) ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Always the same one for a tile, which has read it, and another one for each tile beside it.
  private workerOf({ x, y }: Square): HouseWorker | undefined {
    if (!this.workers.length) {
      const { least, most, ofCores } = WORKERS
      const length = Math.min(most, Math.max(least, Math.floor(navigator.hardwareConcurrency * ofCores)))
      this.workers = Array.from({ length }, () => new HouseWorker())
    }
    return this.workers[(x + 2 * y) % this.workers.length]
  }
}

export const houseTiles = new HouseTiles()
