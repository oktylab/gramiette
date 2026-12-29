import type { Site } from '@/page/map/groundHeights'
import { WALL } from './outline'

// The ground is asked for at every so many metres.
const STEP_M = 6
const FIRST = 256

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Places on the ground with their heights. One after the other every house of a tile uses the same lists: thousands of
// small ones took longer than the roofs.
export class GroundPlaces {
  x = new Float64Array(FIRST)
  y = new Float64Array(FIRST)
  // The height of the ground there.
  metres = new Float64Array(FIRST)
  count = 0
  highest = -Infinity
  // Of all heights, and of their squares.
  private sum = 0
  private squares = 0
  private readonly crossed: number[] = []
  private readonly site: Site

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(site: Site) {
    this.site = site
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  clear(): void {
    this.count = 0
    this.highest = -Infinity
    this.sum = 0
    this.squares = 0
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get mean(): number {
    return this.sum / this.count
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // No plane that lies as close to these heights as it can falls by more than this between two of the places.
  get mostFall(): number {
    return Math.sqrt(2 * Math.max(0, this.squares - this.sum * this.mean))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  add(x: number, y: number): void {
    const { site, count } = this
    if (count === this.x.length) {
      this.x = twice(this.x)
      this.y = twice(this.y)
      this.metres = twice(this.metres)
    }
    this.x[count] = x
    this.y[count] = y
    const metres = site.groundAt(x / site.across, y / site.across)
    this.metres[count] = metres
    this.highest = Math.max(this.highest, metres)
    this.sum += metres
    this.squares += metres * metres
    this.count++
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  addWalls(ring: number[]): void {
    for (let i = 0; i < ring.length; i += WALL) {
      const next = i + WALL < ring.length ? i + WALL : 0
      const [x, y] = [ring[i] ?? 0, ring[i + 1] ?? 0]
      const [east, south] = [(ring[next] ?? 0) - x, (ring[next + 1] ?? 0) - y]
      const steps = Math.ceil((ring[i + 4] ?? 0) / STEP_M)
      for (let step = 0; step < steps; step++) this.add(x + (east * step) / steps, y + (south * step) / steps)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Line by line from north to south, between each two walls that a line meets.
  addInside(rings: number[][]): void {
    let [north, south, west, east] = [Infinity, -Infinity, Infinity, -Infinity]
    const [outer = []] = rings
    for (let i = 0; i < outer.length; i += WALL) {
      const [x, y] = [outer[i] ?? 0, outer[i + 1] ?? 0]
      north = Math.min(north, y)
      south = Math.max(south, y)
      west = Math.min(west, x)
      east = Math.max(east, x)
    }
    // none fits into one that is so narrow
    if (east - west < STEP_M) return
    for (let y = north + STEP_M / 2; y < south; y += STEP_M) {
      const walls = this.cross(rings, y)
      for (let i = 0; i + 1 < walls.length; i += 2) {
        const from = walls[i] ?? 0
        const steps = Math.floor(((walls[i + 1] ?? from) - from) / STEP_M)
        for (let step = 0; step < steps; step++) this.add(from + (step + 0.5) * STEP_M, y)
      }
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Where the walls cross a line from west to east.
  private cross(rings: number[][], line: number): number[] {
    const { crossed } = this
    crossed.length = 0
    for (const ring of rings) {
      let [x, y] = [ring[ring.length - WALL] ?? 0, ring[ring.length - WALL + 1] ?? 0]
      for (let i = 0; i < ring.length; i += WALL) {
        const [toX, toY] = [ring[i] ?? 0, ring[i + 1] ?? 0]
        if (y < line !== toY < line) crossed.push(x + ((toX - x) * (line - y)) / (toY - y))
        x = toX
        y = toY
      }
    }
    const [one = 0, other = 0] = crossed
    if (crossed.length > 2) crossed.sort((a, b) => a - b)
    else if (one > other) crossed.reverse()
    return crossed
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function twice(numbers: Float64Array): Float64Array<ArrayBuffer> {
  const larger = new Float64Array(2 * numbers.length)
  larger.set(numbers)
  return larger
}
