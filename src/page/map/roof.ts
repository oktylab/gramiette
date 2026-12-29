import type { Point } from './outline'
import type { Site } from './site'

// A roof stays at least this far above the ground everywhere under it.
const CLEAR_M = 2.5
// The ground is asked for at every so many metres.
const STEP_M = 6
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

interface Ground extends Point {
  metres: number
}

export const roofAt = ({ high, east, south }: Roof, middle: Point, { x, y }: Point): number =>
  high + east * (x - middle.x) + south * (y - middle.y)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `top` metres above its ground, and nowhere under the hill it stands on.
export function roofOf({ rings, middle, top }: { rings: Point[][]; middle: Point; top: number }, site: Site): Roof {
  const { across, groundAt } = site
  const on = ({ x, y }: Point): Ground => ({ x, y, metres: groundAt({ x: x / across, y: y / across }) })
  const under = [...alongWalls(rings), ...inside(rings)].map(on)
  const line = sharedOf(rings[0] ?? [], across)
    .flatMap(around)
    .map(on)
  const known = line.length ? line : under
  const lean = leanOf(known, Math.max(LEVEL_M, top))
  const level = { high: 0, ...lean }
  const over = (ground: Ground): number => ground.metres - roofAt(level, middle, ground)
  const highest = under.map(over).reduce((one, other) => Math.max(one, other), -Infinity)
  return { ...lean, high: Math.max(meanOf(known.map(over)) + top, highest + CLEAR_M) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The slope that lies closest to the ground, less what a level roof can stand on.
function leanOf(under: Ground[], level: number): Pick<Roof, 'east' | 'south'> {
  const [x, y, z] = [under.map((at) => at.x), under.map((at) => at.y), under.map(({ metres }) => metres)]
  const [xx, xy, yy] = [together(x, x), together(x, y), together(y, y)]
  const [xz, yz] = [together(x, z), together(y, z)]
  const whole = xx * yy - xy * xy
  if (whole < 1) return { east: 0, south: 0 }
  const east = (xz * yy - yz * xy) / whole
  const south = (yz * xx - xz * xy) / whole
  const heights = under.map((at) => east * at.x + south * at.y)
  const falls = heights.reduce((a, b) => Math.max(a, b), -Infinity) - heights.reduce((a, b) => Math.min(a, b), Infinity)
  if (falls <= level) return { east: 0, south: 0 }
  const share = Math.min(1 - level / falls, STEEPEST / Math.hypot(east, south))
  return { east: share * east, south: share * south }
}

const meanOf = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function together(one: number[], other: number[]): number {
  const [a, b] = [meanOf(one), meanOf(other)]
  return one.reduce((sum, value, i) => sum + (value - a) * ((other[i] ?? 0) - b), 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function alongWalls(rings: Point[][]): Point[] {
  return rings.flatMap((ring) =>
    ring.flatMap((from, i) => {
      const to = ring[(i + 1) % ring.length] ?? from
      const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / STEP_M)
      return Array.from({ length: steps }, (_, step) => ({
        x: from.x + ((to.x - from.x) * step) / steps,
        y: from.y + ((to.y - from.y) * step) / steps,
      }))
    }),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Line by line from north to south, between each two walls that a line meets.
function inside(rings: Point[][]): Point[] {
  const south = (rings[0] ?? []).map(({ y }) => y)
  const first = south.reduce((a, b) => Math.min(a, b), Infinity) + STEP_M / 2
  const lines = Math.max(0, Math.ceil((south.reduce((a, b) => Math.max(a, b), -Infinity) - first) / STEP_M))
  return Array.from({ length: lines }, (_, line) => first + line * STEP_M).flatMap((y) => {
    const walls = rings.flatMap((ring) => crossingsOf(ring, 'y', y)).toSorted((a, b) => a - b)
    return walls.flatMap((from, i) => {
      if (i % 2) return []
      const wide = (walls[i + 1] ?? from) - from
      return Array.from({ length: Math.floor(wide / STEP_M) }, (_, step) => ({ x: from + (step + 0.5) * STEP_M, y }))
    })
  })
}

// Two tiles draw the two halves of a house on their line, under one roof. Both know all of a small one. Of a long one
// that is cut off in one of them, both know only the places where its walls cross the line.
const sharedOf = (ring: Point[], across: number): Point[] =>
  [0, across].flatMap((line) => [
    ...(isLong(ring, 'x', { line, across }) ? crossingsOf(ring, 'x', line).map((y) => ({ x: line, y })) : []),
    ...(isLong(ring, 'y', { line, across }) ? crossingsOf(ring, 'y', line).map((x) => ({ x, y: line })) : []),
  ])

// Beyond the line it goes on further than the other tile sees.
const isLong = (ring: Point[], along: 'x' | 'y', { line, across }: { line: number; across: number }): boolean =>
  ring.some((corner) => Math.abs(corner[along] - line) > SEEN * across - 0.01)

const around = ({ x, y }: Point): Point[] => [
  { x, y },
  { x: x - AROUND_M, y },
  { x: x + AROUND_M, y },
  { x, y: y - AROUND_M },
  { x, y: y + AROUND_M },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where an outline crosses a straight line from north to south (`x`) or from west to east (`y`).
function crossingsOf(ring: Point[], along: 'x' | 'y', line: number): number[] {
  const beside = along === 'x' ? 'y' : 'x'
  return ring.flatMap((to, i) => {
    const from = ring.at(i - 1) ?? to
    if (from[along] < line === to[along] < line) return []
    return [from[beside] + ((to[beside] - from[beside]) * (line - from[along])) / (to[along] - from[along])]
  })
}
