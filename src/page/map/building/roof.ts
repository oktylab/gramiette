import type { Site } from '@/page/map/groundHeights'
import { GroundPlaces } from './GroundPlaces'
import { longOf, type Point, WALL } from './outline'

// A roof stays at least this far above the ground everywhere under it.
const CLEAR_M = 2.5
// The ground under a house may fall by this much, or by its own height, and its roof stays level. Of more than that the
// roof takes its part and leans with the hill, or the wall on the low side would be a tower.
const LEVEL_M = 6
// Metres down for each metre along, at most.
const STEEPEST = 0.6
// A tile holds the houses of the next one up to this share of its width.
const SEEN = 1 / 64
// Metres that the ground is looked at to each side of the line between two tiles.
const AROUND_M = 12

export interface Roof {
  /** metres above the sea over the middle of the house */
  high: number
  /** metres that it rises for each metre to the east and to the south */
  east: number
  south: number
}

export const roofAt = ({ high, east, south }: Roof, middle: Point, x: number, y: number): number =>
  high + east * (x - middle.x) + south * (y - middle.y)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The roofs of the houses of one tile.
export class Roofs {
  private readonly site: Site
  // Under one house, and around the places where it crosses the line to the tile beside.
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
  // `top` metres above its ground, and nowhere under the hill it stands on.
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
// How far the ground is above a roof that would lie on the sea.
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
// The slope that lies closest to the ground, less what a level roof can stand on. Null where that is all of it.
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
// Two tiles draw the two halves of a house on their line, under one roof. Both know all of a small one. Of a long one
// that is cut off in one of them, both know only the places where its walls cross the line.
function sharedOf(ring: number[], across: number): Point[] {
  // most houses are far from any line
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
// Beyond the line it goes on further than the other tile sees. `along` is 0 for x and 1 for y.
function isLong(ring: number[], along: 0 | 1, { line, across }: { line: number; across: number }): boolean {
  for (let i = along; i < ring.length; i += WALL)
    if (Math.abs((ring[i] ?? 0) - line) > SEEN * across - 0.01) return true
  return false
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where an outline crosses a straight line from north to south (0) or from west to east (1).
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
