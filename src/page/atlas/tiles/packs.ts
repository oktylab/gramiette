import { AREA, FAR_ZOOM, MAP_LAYER_IDS, MAP_LAYERS, type MapLayerId } from '@/config/offlineMap'
import { packKey, parentOf } from '@/page/atlas/offline/area'
import type { Place } from '@/rules/activity/line/line'
import { type Square, squareAt } from './square'

export interface PackPlan {
  key: string
  layer: MapLayerId
  tiles: Square[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function packsAt(place: Place): string[] {
  const square = squareAt(place, AREA.zoom)
  return MAP_LAYER_IDS.flatMap((layer) =>
    MAP_LAYERS[layer].packs.flatMap(({ root }) => (root === AREA.zoom ? [packKey(layer, square)] : [])),
  )
}
