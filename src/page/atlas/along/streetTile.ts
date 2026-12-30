import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import type { Square } from '@/page/atlas/tiles/square'

export const STEPS = 4096

const WALKED = ['trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'track', 'path']

export interface Dot {
  x: number
  y: number
}

export interface TileStreet {
  kind: string
  level: string
  dots: Dot[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function streetsOf(tile: ArrayBuffer, { x, y }: Square): TileStreet[] {
  const layer = tile.byteLength ? new VectorTile(new PbfReader(tile)).layers.transportation : undefined
  if (!layer) return []
  const size = STEPS / layer.extent
  return Array.from({ length: layer.length }, (_, i) => layer.feature(i)).flatMap((feature) => {
    const { class: name, subclass, brunnel, layer: height } = feature.properties
    const kind = subclass === 'pedestrian' ? subclass : String(name)
    if (!WALKED.includes(String(name))) return []
    return feature.loadGeometry().flatMap((line) =>
      insideOf(line.map((dot) => ({ x: dot.x * size, y: dot.y * size }))).map((dots) => ({
        kind,
        level: `${String(brunnel ?? '')}${String(height ?? '')}`,
        dots: dots.map((dot) => ({ x: x * STEPS + Math.round(dot.x), y: y * STEPS + Math.round(dot.y) })),
      })),
    )
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function insideOf(line: Dot[]): Dot[][] {
  const pieces: Dot[][] = []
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
function cutAt(from: Dot, to: Dot): [Dot, Dot] | null {
  let [first, last] = [0, 1]
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  for (const [by, room] of [
    [-dx, from.x],
    [dx, STEPS - from.x],
    [-dy, from.y],
    [dy, STEPS - from.y],
  ] as const) {
    if (!by && room < 0) return null
    if (by < 0) first = Math.max(first, room / by)
    if (by > 0) last = Math.min(last, room / by)
  }
  if (first >= last) return null
  const at = (share: number): Dot => ({ x: from.x + dx * share, y: from.y + dy * share })
  return [first ? at(first) : from, last < 1 ? at(last) : to]
}
