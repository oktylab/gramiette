import type { UiPoint } from '@/frontend/schemas/uiShapes'
import type { StreetLine } from '@/shared/schemas/activity/activityTrack'
import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import { MAP_ZOOM } from '@/frontend/config/map/map'
import { MAP_STREETS } from '@/frontend/config/map/mapStreets'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import { metresAcross, placeIn, type MapSquare, squareAt } from './mapSquare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapTileStreet {
  kind: string
  level: string
  dots: UiPoint[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function streetsOf(tile: ArrayBuffer, { x, y }: MapSquare): MapTileStreet[] {
  const layer = tile.byteLength ? new VectorTile(new PbfReader(tile)).layers.transportation : undefined
  if (!layer) return []
  const walked: readonly string[] = MAP_STREETS.walked
  const size = MAP_STREETS.stepsAcross / layer.extent
  return Array.from({ length: layer.length }, (_, i) => layer.feature(i)).flatMap((feature) => {
    const { class: name, subclass, brunnel, layer: height } = feature.properties
    const kind = subclass === 'pedestrian' ? subclass : String(name)
    if (!walked.includes(String(name))) return []
    return feature.loadGeometry().flatMap((line) =>
      insideOf(line.map((dot) => ({ x: dot.x * size, y: dot.y * size }))).map((dots) => ({
        kind,
        level: `${String(brunnel ?? '')}${String(height ?? '')}`,
        dots: dots.map((dot) => ({
          x: x * MAP_STREETS.stepsAcross + Math.round(dot.x),
          y: y * MAP_STREETS.stepsAcross + Math.round(dot.y),
        })),
      })),
    )
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function cellAt(place: LinePlace): { size: number; column: number; row: number } {
  const { x, y } = squareAt(place, MAP_ZOOM.ways, 'exact')
  const size = cellSize(y)
  const [column, row] = [x, y].map((at) => Math.floor((at * MAP_STREETS.stepsAcross) / size))
  return { size, column: column ?? 0, row: row ?? 0 }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function squaresIn(cell: string): MapSquare[] {
  const [size = 1, column = 0, row = 0] = cell.split(',').map(Number)
  const [left, top] = [column * size, row * size].map((step) => Math.floor(step / MAP_STREETS.stepsAcross))
  const [right, bottom] = [(column + 1) * size, (row + 1) * size].map((step) =>
    Math.floor(step / MAP_STREETS.stepsAcross),
  )
  return [...new Set([left, right])].flatMap((x = 0) =>
    [...new Set([top, bottom])].map((y = 0) => ({ z: MAP_ZOOM.ways, x, y })),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function streetsNear(street: MapTileStreet, cells: Set<string>): MapTileStreet[] {
  const [first] = street.dots
  const size = first ? cellSize(first.y / MAP_STREETS.stepsAcross) : 1
  const isIn = ({ x, y }: UiPoint): boolean => cells.has(`${size},${Math.floor(x / size)},${Math.floor(y / size)}`)
  const pieces: UiPoint[][] = []
  let isGoingOn = false
  for (const [i, to] of street.dots.entries()) {
    const from = street.dots[i - 1]
    if (!from) continue
    const steps = Math.ceil((2 * Math.hypot(to.x - from.x, to.y - from.y)) / size) + 1
    const isNear = Array.from({ length: steps + 1 }, (_, k) => k / steps).some((share) =>
      isIn({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }),
    )
    if (isNear && isGoingOn) pieces.at(-1)?.push(to)
    else if (isNear) pieces.push([from, to])
    isGoingOn = isNear
  }
  return pieces.map((dots) => ({ ...street, dots }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function streetLine({ kind, dots }: MapTileStreet): StreetLine {
  const places = dots.map(({ x, y }) =>
    placeIn({ z: MAP_ZOOM.ways, x: 0, y: 0 }, x / MAP_STREETS.stepsAcross, y / MAP_STREETS.stepsAcross),
  )
  const exact = (degrees: number): number => Math.round(degrees * 1e6) / 1e6
  return { kind, lat: places.map(({ lat }) => exact(lat)), lon: places.map(({ lon }) => exact(lon)) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function insideOf(line: UiPoint[]): UiPoint[][] {
  const pieces: UiPoint[][] = []
  for (const [i, to] of line.entries()) {
    const from = line[i - 1]
    const cut = from && cutAt(from, to)
    if (!cut) continue
    const [start, end] = cut
    const last = pieces.at(-1)
    const before = last?.at(-1)
    if (last && before && before.x === start.x && before.y === start.y) last.push(end)
    else pieces.push([start, end])
  }
  return pieces
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cutAt(from: UiPoint, to: UiPoint): [UiPoint, UiPoint] | null {
  let [first, last] = [0, 1]
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  for (const [by, room] of [
    [-dx, from.x],
    [dx, MAP_STREETS.stepsAcross - from.x],
    [-dy, from.y],
    [dy, MAP_STREETS.stepsAcross - from.y],
  ] as const) {
    if (!by && room < 0) return null
    if (by < 0) first = Math.max(first, room / by)
    if (by > 0) last = Math.min(last, room / by)
  }
  if (first >= last) return null
  const at = (share: number): UiPoint => ({ x: from.x + dx * share, y: from.y + dy * share })
  return [first ? at(first) : from, last < 1 ? at(last) : to]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cellSize(y: number): number {
  const band = Math.floor(y / 256) * 256
  return Math.round(MAP_STREETS.aroundM / (metresAcross({ z: MAP_ZOOM.ways, x: 0, y: band }) / MAP_STREETS.stepsAcross))
}
