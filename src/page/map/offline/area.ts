import {
  AREA,
  AREA_LIMITS,
  FAR_ZOOM,
  MAP_LAYER_IDS,
  MAP_LAYERS,
  type MapLayerId,
  type PackShape,
} from '@/config/offlineMap'
import { metresAcross, placeIn, type Square, squareAt } from '@/page/map/square'
import type { Place } from '@/rules/activity/distance'

// A square of the map that is downloaded at once. `x` and `y` are its corner in the north-west.
export interface Area extends Place {
  id: string
  x: number
  y: number
  across: number
}

export interface PackPlan {
  key: string
  layer: MapLayerId
  tiles: Square[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The area with a place in its middle.
export function areaAround({ lat, lon }: Place): Area {
  const { x, y } = squareAt({ lat, lon }, AREA.zoom, 'exact')
  const km = metresAcross({ z: AREA.zoom, x, y }) / 1000
  const across = Math.min(AREA.most, Math.max(AREA.fewest, Math.round(AREA.km / km)))
  const most = 2 ** AREA.zoom
  const left = (Math.round(x - across / 2) + most) % most
  const top = Math.min(most - across, Math.max(0, Math.round(y - across / 2)))
  return { id: `${left}-${top}-${across}`, lat, lon, x: left, y: top, across }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Everything to load for it, in files, the middle first.
export function packsOf(area: Area): PackPlan[] {
  return MAP_LAYER_IDS.flatMap((layer) =>
    MAP_LAYERS[layer].packs.flatMap((shape) =>
      rootsOf(area, shape).map((root) => ({ key: packKey(layer, root), layer, tiles: tilesOf(root, shape) })),
    ),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The file in which one tile lies. Null for one that is never kept.
export function packWith(source: string, square: Square): string | null {
  if (square.z <= FAR_ZOOM) return null
  for (const layer of MAP_LAYER_IDS) {
    if (MAP_LAYERS[layer].source !== source) continue
    const shape = MAP_LAYERS[layer].packs.find(({ from, to }) => square.z >= from && square.z <= to)
    if (shape) return packKey(layer, parentOf(square, shape.root))
  }
  return null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The files without which a place is not there.
export function packsAt(place: Place): string[] {
  const square = squareAt(place, AREA.zoom)
  return MAP_LAYER_IDS.flatMap((layer) =>
    MAP_LAYERS[layer].packs.flatMap(({ root }) => (root === AREA.zoom ? [packKey(layer, square)] : [])),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isWithinLimits(tiles: number, bytes: number): boolean {
  return tiles < AREA_LIMITS.tiles && bytes < AREA_LIMITS.bytes
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function blocksOf(area: Area): Square[] {
  return rootsOf(area, { root: AREA.zoom, from: AREA.zoom, to: AREA.zoom })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Its edges: west, south, east and north. One that lies over the date line goes on beyond 180.
export function edgesOf({ x, y, across }: Area): [number, number, number, number] {
  const from = placeIn({ z: AREA.zoom, x, y }, 0, 0)
  const to = placeIn({ z: AREA.zoom, x, y }, across, across)
  return [from.lon, to.lat, to.lon, from.lat]
}

const packKey = (layer: MapLayerId, { z, x, y }: Square): string => `${layer}-${z}-${x}-${y}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isInArea({ x, y, across }: Area, place: Place): boolean {
  const at = squareAt(place, AREA.zoom)
  const most = 2 ** AREA.zoom
  return (at.x - x + most) % most < across && at.y >= y && at.y < y + across
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function parentOf({ z, x, y }: Square, root: number): Square {
  const parts = 2 ** (z - root)
  return { z: root, x: Math.floor(x / parts), y: Math.floor(y / parts) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rootsOf({ x, y, across }: Area, { root }: PackShape): Square[] {
  const most = 2 ** AREA.zoom
  const middle = across / 2 - 0.5
  const blocks = Array.from({ length: across * across }, (_, i) => [i % across, Math.floor(i / across)] as const)
    .toSorted(([a, b], [c, d]) => Math.hypot(a - middle, b - middle) - Math.hypot(c - middle, d - middle))
    .map(([right, down]) => parentOf({ z: AREA.zoom, x: (x + right) % most, y: y + down }, root))
  return [...new Map(blocks.map((block) => [`${block.x}/${block.y}`, block])).values()]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tilesOf(root: Square, { from, to }: PackShape): Square[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i).flatMap((z) => {
    const parts = 2 ** (z - root.z)
    return Array.from({ length: parts * parts }, (_, i) => ({
      z,
      x: root.x * parts + (i % parts),
      y: root.y * parts + Math.floor(i / parts),
    }))
  })
}
