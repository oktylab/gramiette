import type { Site } from '@/page/atlas/along/groundHeights'
import { GroundPlaces } from './GroundPlaces'
import { longOf, type Point, WALL } from './outline'
import { type Roof, roofAt } from './roof'

const CLEAR_M = 2.5

const LEVEL_M = 6

const STEEPEST = 0.6

const SEEN = 1 / 64

const AROUND_M = 12

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class Roofs {
  private readonly site: Site
  private readonly under: GroundPlaces
  private readonly line: GroundPlaces

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(site: Site) {
    this.site = site
    this.under = new GroundPlaces(site)
    this.line = new GroundPlaces(site)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  roofOf({ rings, middle, top }: { rings: number[][]; middle: Point; top: number }): Roof {
    const { under, line } = this
    under.clear()
    for (const ring of rings) under.addWalls(ring)
    under.addInside(rings)
    line.clear()
    for (const { x, y } of sharedOf(rings[0] ?? [], this.site.across)) {
      line.add(x, y)
      line.add(x - AROUND_M, y)
      line.add(x + AROUND_M, y)
      line.add(x, y - AROUND_M)
      line.add(x, y + AROUND_M)
    }
    const known = line.count ? line : under
    const level = Math.max(LEVEL_M, top)
    const lean = known.mostFall < level ? null : leanOf(known, level)
    if (!lean) return { east: 0, south: 0, high: Math.max(known.mean + top, under.highest + CLEAR_M) }
    const [usual, highest] = [overOf(known, lean, middle).mean, overOf(under, lean, middle).most]
    return { ...lean, high: Math.max(usual + top, highest + CLEAR_M) }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function overOf({ x, y, metres, count }: GroundPlaces, level: Roof, middle: Point): { mean: number; most: number } {
  let [sum, most] = [0, -Infinity]
  for (let i = 0; i < count; i++) {
    const over = (metres[i] ?? 0) - roofAt(level, middle, x[i] ?? 0, y[i] ?? 0)
    sum += over
    most = Math.max(most, over)
  }
  return { mean: sum / count, most }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function leanOf(places: GroundPlaces, level: number): Roof | null {
  const { x, y, metres, count } = places
  const [meanX, meanY, meanZ] = [meanOf(x, count), meanOf(y, count), places.mean]
  let [xx, xy, yy, xz, yz] = [0, 0, 0, 0, 0]
  for (let i = 0; i < count; i++) {
    const [dx, dy, dz] = [(x[i] ?? 0) - meanX, (y[i] ?? 0) - meanY, (metres[i] ?? 0) - meanZ]
    xx += dx * dx
    xy += dx * dy
    yy += dy * dy
    xz += dx * dz
    yz += dy * dz
  }
  const whole = xx * yy - xy * xy
  if (whole < 1) return null
  const east = (xz * yy - yz * xy) / whole
  const south = (yz * xx - xz * xy) / whole
  const falls = fallOf(places, east, south)
  if (falls <= level) return null
  const share = Math.min(1 - level / falls, STEEPEST / longOf(east, south))
  return { high: 0, east: share * east, south: share * south }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fallOf({ x, y, count }: GroundPlaces, east: number, south: number): number {
  let [low, high] = [Infinity, -Infinity]
  for (let i = 0; i < count; i++) {
    const at = east * (x[i] ?? 0) + south * (y[i] ?? 0)
    low = Math.min(low, at)
    high = Math.max(high, at)
  }
  return high - low
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function meanOf(values: Float64Array, count: number): number {
  let sum = 0
  for (let i = 0; i < count; i++) sum += values[i] ?? 0
  return sum / count
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sharedOf(ring: number[], across: number): Point[] {
  if (!isOnLine(ring, across)) return []
  return [0, across].flatMap((line) => [
    ...(isLong(ring, 0, { line, across }) ? crossingsOf(ring, 0, line).map((y) => ({ x: line, y })) : []),
    ...(isLong(ring, 1, { line, across }) ? crossingsOf(ring, 1, line).map((x) => ({ x, y: line })) : []),
  ])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOnLine(ring: number[], across: number): boolean {
  for (let i = 0; i < ring.length; i += WALL) {
    const [x, y] = [ring[i] ?? 0, ring[i + 1] ?? 0]
    if (x < 0 || y < 0 || x >= across || y >= across) return true
  }
  return false
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isLong(ring: number[], along: 0 | 1, { line, across }: { line: number; across: number }): boolean {
  for (let i = along; i < ring.length; i += WALL)
    if (Math.abs((ring[i] ?? 0) - line) > SEEN * across - 0.01) return true
  return false
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function crossingsOf(ring: number[], along: 0 | 1, line: number): number[] {
  const crossings: number[] = []
  let come = ring.length - WALL
  for (let go = 0; go < ring.length; go += WALL) {
    const [from, to] = [ring[come + along] ?? 0, ring[go + along] ?? 0]
    const [beside, next] = [ring[come + 1 - along] ?? 0, ring[go + 1 - along] ?? 0]
    if (from < line !== to < line) crossings.push(beside + ((next - beside) * (line - from)) / (to - from))
    come = go
  }
  return crossings
}
