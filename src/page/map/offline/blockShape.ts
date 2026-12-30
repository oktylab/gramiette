import { placeIn, type Square } from '@/page/map/square'

// How much of the side of a square a corner is round for, and in how many pieces.
const ROUND = 0.14
const PIECES = 5
// As far up and down as a square map goes.
const POLE = 85.0511
const WORLD = [
  [-180, POLE],
  [180, POLE],
  [180, -POLE],
  [-180, -POLE],
  [-180, POLE],
]

type Point = readonly [x: number, y: number]
type Side = { from: Point; to: Point }

const nameOf = ([x, y]: Point): string => `${x}/${y}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Many squares of one zoom as one shape with one edge around all of them, and one around each hole.
export function shapeOf(blocks: Square[]): GeoJSON.MultiPolygon {
  const z = blocks[0]?.z ?? 0
  const rings = ringsOf(blocks)
  const holes = rings.filter((ring) => areaOf(ring) < 0)
  const drawn = (ring: Point[]): number[][] => {
    const places = rounded(ring).map(([x, y]) => placeIn({ z, x: 0, y: 0 }, x, y))
    return [...places, ...places.slice(0, 1)].map(({ lat, lon }) => [lon, lat])
  }
  return {
    type: 'MultiPolygon',
    coordinates: rings
      .filter((ring) => areaOf(ring) > 0)
      .map((ring) => [drawn(ring), ...holes.filter((hole) => isHoleOf(hole, ring, rings)).map(drawn)]),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// All of the world but these squares.
export function restOf(blocks: Square[]): GeoJSON.MultiPolygon {
  const { coordinates } = shapeOf(blocks)
  return {
    type: 'MultiPolygon',
    coordinates: [
      [WORLD, ...coordinates.flatMap((rings) => rings.slice(0, 1))],
      ...coordinates.flatMap((rings) => rings.slice(1).map((hole) => [hole])),
    ],
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The sides with a square on one hand only, one after the other. Clockwise around a shape, the other way around a hole.
function ringsOf(blocks: Square[]): Point[][] {
  const known = new Set(blocks.map(({ x, y }) => nameOf([x, y])))
  const sides = new Map<string, Side[]>()
  const add = (from: Point, to: Point): void => {
    sides.set(nameOf(from), [...(sides.get(nameOf(from)) ?? []), { from, to }])
  }
  for (const { x, y } of blocks) {
    if (!known.has(nameOf([x, y - 1]))) add([x, y], [x + 1, y])
    if (!known.has(nameOf([x + 1, y]))) add([x + 1, y], [x + 1, y + 1])
    if (!known.has(nameOf([x, y + 1]))) add([x + 1, y + 1], [x, y + 1])
    if (!known.has(nameOf([x - 1, y]))) add([x, y + 1], [x, y])
  }
  const rings: Point[][] = []
  for (const starts of sides.values()) {
    while (starts.length) rings.push(cornersOnly(walked(sides, starts)))
  }
  return rings
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where two squares only touch with a corner, it turns right and stays with its own.
function walked(sides: Map<string, Side[]>, starts: Side[]): Point[] {
  const ring: Point[] = []
  let side = starts.pop()
  while (side) {
    const { from, to } = side
    ring.push(from)
    const next = sides.get(nameOf(to)) ?? []
    const right = next.findIndex((one) => turnOf(from, to, one.to) > 0)
    side = next.splice(Math.max(0, right), 1)[0]
  }
  return ring
}

const turnOf = ([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point): number =>
  (bx - ax) * (cy - by) - (by - ay) * (cx - bx)

const cornersOnly = (ring: Point[]): Point[] =>
  ring.filter((at, i) => turnOf(ring.at(i - 1) ?? at, at, ring[(i + 1) % ring.length] ?? at) !== 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rounded(ring: Point[]): Point[] {
  return ring.flatMap((corner, i) => {
    const before = toward(corner, ring.at(i - 1) ?? corner)
    const after = toward(corner, ring[(i + 1) % ring.length] ?? corner)
    return Array.from({ length: PIECES + 1 }, (_, k): Point => {
      const t = k / PIECES
      const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2]
      return [before[0] * a + corner[0] * b + after[0] * c, before[1] * a + corner[1] * b + after[1] * c]
    })
  })
}

const toward = ([x, y]: Point, [a, b]: Point): Point => [x + Math.sign(a - x) * ROUND, y + Math.sign(b - y) * ROUND]

const areaOf = (ring: Point[]): number =>
  ring.reduce((sum, [x, y], i) => {
    const [a, b] = ring[(i + 1) % ring.length] ?? [x, y]
    return sum + (x * b - a * y) / 2
  }, 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Of all shapes around a hole the smallest is its own.
function isHoleOf(hole: Point[], ring: Point[], rings: Point[][]): boolean {
  const around = rings.filter((one) => areaOf(one) > 0 && isIn(hole, one)).toSorted((a, b) => areaOf(a) - areaOf(b))
  return around[0] === ring
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The middle of the square beside its first corner decides, which never lies on an edge.
function isIn([first]: Point[], ring: Point[]): boolean {
  const [x, y] = [(first?.[0] ?? 0) + 0.01, (first?.[1] ?? 0) + 0.013]
  return ring.reduce((is, [ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length] ?? [ax, ay]
    const isCrossed = ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax
    return isCrossed ? !is : is
  }, false)
}
