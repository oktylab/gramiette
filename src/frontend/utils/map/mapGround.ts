import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { MAP_UNSURE } from '@/frontend/config/map/mapUnsure'
import type { MapFine } from '@/frontend/config/map/mapFine'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import { mean } from '@/shared/utils/numbers'
import { type MapField, mapField, type MapRound } from './mapField'
import { mapApart } from './mapApart'
import { lonNear } from './mapSquare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapGround {
  key: string
  origin: LinePlace
  field: MapField
  outlines: LinePlace[][]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Side = 'top' | 'right' | 'bottom' | 'left'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Doubtful {
  places: LinePlace[]
  doubts: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapGround(stretches: Doubtful[], { areaMelt }: MapFine, before: MapGround[] = []): MapGround[] {
  const origin = stretches.find(({ places }) => places.length)?.places[0]
  if (!origin) return []
  const east = MAP_UNSURE.metresPerDegree * Math.cos((origin.lat * Math.PI) / 180)
  const placeAt = ({ x, y }: UiPoint): LinePlace => ({
    lat: origin.lat + y / MAP_UNSURE.metresPerDegree,
    lon: origin.lon + x / east,
  })
  const rounds = stretches.flatMap(({ places, doubts }) => {
    const known = doubts.filter(Boolean)
    if (!known.length) return []
    const smooth = (values: number[]): number[] => evened(evened(values))
    const xs = smooth(places.map(({ lon }) => (lonNear(lon, origin.lon) - origin.lon) * east))
    const ys = smooth(places.map(({ lat }) => (lat - origin.lat) * MAP_UNSURE.metresPerDegree))
    const rs = smooth(doubts.map((doubt) => doubt || mean(known)))
    return thinned(rs.map((r, i) => ({ x: xs[i] ?? 0, y: ys[i] ?? 0, r })))
  })
  return grouped(rounds).map((group) => {
    const key = JSON.stringify([origin.lat, origin.lon, areaMelt, group])
    const known = before.find((ground) => ground.key === key)
    if (known) return known
    const field = mapField(group, areaMelt / 100)
    return { key, origin, field, outlines: outlinesOf(field).map((outline) => outline.map(placeAt)) }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const evened = (values: number[]): number[] =>
  values.map((_, i) => {
    const over = Math.min(MAP_UNSURE.evenedOver, i, values.length - 1 - i)
    return mean(values.slice(i - over, i + over + 1))
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function thinned(rounds: MapRound[]): MapRound[] {
  const kept: MapRound[] = []
  for (const [i, one] of rounds.entries()) {
    const last = kept.at(-1)
    if (!last || i === rounds.length - 1 || mapApart(one, last) >= one.r * MAP_UNSURE.nextShare) kept.push(one)
  }
  return kept
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function grouped(rounds: MapRound[]): MapRound[][] {
  let groups: MapRound[][] = []
  for (const one of rounds) {
    const isNear = (group: MapRound[]): boolean => group.some((other) => mapApart(one, other) < one.r + other.r)
    const near = groups.filter(isNear)
    groups = [...groups.filter((group) => !near.includes(group)), [...near.flat(), one]]
  }
  return groups
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function outlinesOf(field: MapField): UiPoint[][] {
  const { wide, high } = field
  const next = new Map<number, number>()
  for (let row = 0; row < high - 1; row++) {
    for (let column = 0; column < wide - 1; column++) {
      for (const [from, to] of MAP_UNSURE.crossings[insideOf(field, row, column)] ?? [])
        next.set(edgeAt(wide, row, column, from), edgeAt(wide, row, column, to))
    }
  }
  const outlines: UiPoint[][] = []
  for (let [begin] = next.keys(); begin !== undefined; [begin] = next.keys()) {
    const outline: UiPoint[] = []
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
function insideOf({ values, wide }: MapField, row: number, column: number): number {
  const at = row * wide + column
  return [at, at + 1, at + wide + 1, at + wide].reduce((all, i, bit) => all + ((values[i] ?? 0) < 0 ? 1 << bit : 0), 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function edgeAt(wide: number, row: number, column: number, side: Side): number {
  const at = row * wide + column
  if (side === 'top') return 2 * at
  if (side === 'bottom') return 2 * (at + wide)
  return 2 * (side === 'left' ? at : at + 1) + 1
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function crossing({ values, wide, cell, left, top }: MapField, edge: number): UiPoint {
  const at = edge >> 1
  const isDown = edge % 2 === 1
  const [one = 0, other = 0] = [values[at], values[at + (isDown ? wide : 1)]]
  const share = one === other ? 0.5 : one / (one - other)
  const [column, row] = [at % wide, Math.floor(at / wide)]
  return { x: left + (column + (isDown ? 0 : share)) * cell, y: top + (row + (isDown ? share : 0)) * cell }
}
