import { MercatorCoordinate } from 'maplibre-gl'
import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { mean } from '@/domain/numbers'
import type { Place } from '@/rules/activity/line/line'

const FINE = 1 / 7

const EVEN = 0.75

const MOST = 14_000

const METRES_PER_DEGREE = 111_320

const OVER = 12

const NEXT = 0.12

const [TOP, RIGHT, BOTTOM, LEFT] = [0, 1, 2, 3]

const LINES: Record<number, [number, number][]> = {
  1: [[LEFT, TOP]],
  2: [[TOP, RIGHT]],
  3: [[LEFT, RIGHT]],
  4: [[RIGHT, BOTTOM]],
  5: [
    [LEFT, TOP],
    [RIGHT, BOTTOM],
  ],
  6: [[TOP, BOTTOM]],
  7: [[LEFT, BOTTOM]],
  8: [[BOTTOM, LEFT]],
  9: [[BOTTOM, TOP]],
  10: [
    [TOP, RIGHT],
    [BOTTOM, LEFT],
  ],
  11: [[BOTTOM, RIGHT]],
  12: [[RIGHT, LEFT]],
  13: [[RIGHT, TOP]],
  14: [[TOP, LEFT]],
}

interface Look {
  ink: MapInk
  much: number
  project: (place: Place) => { x: number; y: number } | null
}

interface Round {
  x: number
  y: number
  r: number
}

interface Field {
  values: Float32Array
  wide: number
  high: number
  cell: number
  left: number
  top: number
}

export interface Ground {
  origin: Place
  field: Field
  outlines: Place[][]
}

interface Doubtful {
  places: Place[]
  doubts: number[]
}

interface Corner {
  x: number
  y: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function metreAt({ lat, lon }: Place): Place {
  const metre = MercatorCoordinate.fromLngLat([lon, lat]).meterInMercatorCoordinateUnits()
  return { lat: 360 * metre * Math.cos((lat * Math.PI) / 180), lon: 360 * metre }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawGround(pen: CanvasRenderingContext2D, grounds: Ground[], look: Look): void {
  const { ink, much, project } = look
  pen.save()
  pen.globalAlpha = Math.min(1, ink.doubt * much)
  pen.fillStyle = ink.unsure
  for (const ground of grounds) {
    const path = new Path2D()
    for (const outline of ground.outlines) {
      const line = outline.flatMap((place) => project(place) ?? [])
      for (const [i, { x, y }] of line.entries()) path[i ? 'lineTo' : 'moveTo'](x, y)
      if (line.length) path.closePath()
    }
    pen.fill(path, 'evenodd')
  }
  pen.restore()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fieldOf(rounds: Round[], melt: number): Field {
  const least = Math.min(...rounds.map(({ r }) => r))
  const room = least * 1.1
  const left = Math.min(...rounds.map(({ x, r }) => x - r)) - room
  const top = Math.min(...rounds.map(({ y, r }) => y - r)) - room
  const right = Math.max(...rounds.map(({ x, r }) => x + r)) + room
  const bottom = Math.max(...rounds.map(({ y, r }) => y + r)) + room
  const cell = Math.max(least * FINE, Math.sqrt(((right - left) * (bottom - top)) / MOST))
  const [wide, high] = [Math.ceil((right - left) / cell) + 1, Math.ceil((bottom - top) / cell) + 1]
  const values = new Float32Array(wide * high)
  for (let i = 0; i < values.length; i++) {
    const [x, y] = [left + (i % wide) * cell, top + Math.floor(i / wide) * cell]
    let nearest = Infinity
    for (const round of rounds) nearest = Math.min(nearest, Math.hypot(x - round.x, y - round.y) - round.r)
    values[i] = nearest
  }
  const over = Math.round((least * EVEN * melt) / cell)
  const field = { values, wide, high, cell, left, top }
  for (const by of [1, wide, 1, wide]) even(field, by, over)
  const drawnIn = (over * (over + 1) * cell ** 2) / (3 * least)
  for (let i = 0; i < values.length; i++) values[i] = (values[i] ?? 0) - drawnIn
  return field
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function even({ values, wide, high }: Field, by: number, over: number): void {
  const [lines, long, step] = by === 1 ? [high, wide, wide] : [wide, high, 1]
  const line = new Float32Array(long)
  for (let i = 0; i < lines; i++) {
    for (let k = 0; k < long; k++) line[k] = values[i * step + k * by] ?? 0
    for (let k = 0; k < long; k++) {
      let sum = 0
      for (let near = k - over; near <= k + over; near++) sum += line[Math.min(long - 1, Math.max(0, near))] ?? 0
      values[i * step + k * by] = sum / (2 * over + 1)
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function groundOf(stretches: Doubtful[], { areaMelt }: MapFine): Ground[] {
  const origin = stretches.find(({ places }) => places.length)?.places[0]
  if (!origin) return []
  const east = METRES_PER_DEGREE * Math.cos((origin.lat * Math.PI) / 180)
  const placeAt = ({ x, y }: { x: number; y: number }): Place => ({
    lat: origin.lat + y / METRES_PER_DEGREE,
    lon: origin.lon + x / east,
  })
  const rounds = stretches.flatMap(({ places, doubts }) => {
    const known = doubts.filter(Boolean)
    if (!known.length) return []
    const smooth = (values: number[]): number[] => evened(evened(values))
    const xs = smooth(places.map(({ lon }) => (lon - origin.lon) * east))
    const ys = smooth(places.map(({ lat }) => (lat - origin.lat) * METRES_PER_DEGREE))
    const rs = smooth(doubts.map((doubt) => doubt || mean(known)))
    return thinned(rs.map((r, i) => ({ x: xs[i] ?? 0, y: ys[i] ?? 0, r })))
  })
  return grouped(rounds).map((group) => {
    const field = fieldOf(group, areaMelt / 100)
    return { origin, field, outlines: outlineOf(field).map((outline) => outline.map(placeAt)) }
  })
}

const evened = (values: number[]): number[] =>
  values.map((_, i) => {
    const over = Math.min(OVER, i, values.length - 1 - i)
    return mean(values.slice(i - over, i + over + 1))
  })

const farOf = (one: Round, other: Round): number => Math.hypot(one.x - other.x, one.y - other.y)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function thinned(rounds: Round[]): Round[] {
  const kept: Round[] = []
  for (const [i, one] of rounds.entries()) {
    const last = kept.at(-1)
    if (!last || i === rounds.length - 1 || farOf(one, last) >= one.r * NEXT) kept.push(one)
  }
  return kept
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function grouped(rounds: Round[]): Round[][] {
  let groups: Round[][] = []
  for (const one of rounds) {
    const isNear = (group: Round[]): boolean => group.some((other) => farOf(one, other) < one.r + other.r)
    const near = groups.filter(isNear)
    groups = [...groups.filter((group) => !near.includes(group)), [...near.flat(), one]]
  }
  return groups
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function outlineOf(field: Field): Corner[][] {
  const { wide, high } = field
  const next = new Map<number, number>()
  for (let row = 0; row < high - 1; row++) {
    for (let column = 0; column < wide - 1; column++) {
      for (const [from, to] of LINES[insideOf(field, row, column)] ?? [])
        next.set(edgeAt(wide, row, column, from), edgeAt(wide, row, column, to))
    }
  }
  const outlines: Corner[][] = []
  for (let [begin] = next.keys(); begin !== undefined; [begin] = next.keys()) {
    const outline: Corner[] = []
    for (let edge: number | undefined = begin; edge !== undefined;) {
      const after: number | undefined = next.get(edge)
      next.delete(edge)
      if (after !== undefined) outline.push(crossing(field, edge))
      edge = after
    }
    outlines.push(outline)
  }
  return outlines
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function insideOf({ values, wide }: Field, row: number, column: number): number {
  const at = row * wide + column
  return [at, at + 1, at + wide + 1, at + wide].reduce((all, i, bit) => all + ((values[i] ?? 0) < 0 ? 1 << bit : 0), 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function edgeAt(wide: number, row: number, column: number, side: number): number {
  const at = row * wide + column
  if (side === TOP) return 2 * at
  if (side === BOTTOM) return 2 * (at + wide)
  return 2 * (side === LEFT ? at : at + 1) + 1
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function crossing({ values, wide, cell, left, top }: Field, edge: number): Corner {
  const at = edge >> 1
  const isDown = edge % 2 === 1
  const [one = 0, other = 0] = [values[at], values[at + (isDown ? wide : 1)]]
  const share = one === other ? 0.5 : one / (one - other)
  const [column, row] = [at % wide, Math.floor(at / wide)]
  return { x: left + (column + (isDown ? 0 : share)) * cell, y: top + (row + (isDown ? share : 0)) * cell }
}
