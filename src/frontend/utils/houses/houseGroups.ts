import { HOUSE_MESH } from '@/frontend/config/houses/houseMesh'
import { classifyRings, VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface House {
  rings: number[][]
  top: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function houseGroups(tile: ArrayBuffer): House[] {
  const layer = tile.byteLength ? new VectorTile(new PbfReader(tile)).layers.building : undefined
  if (!layer) return []
  const { extent } = layer
  return Array.from({ length: layer.length }, (_, i) => layer.feature(i)).flatMap((feature) => {
    const { render_height: height, hide_3d: isHidden } = feature.properties
    if (isHidden) return []
    const top = typeof height === 'number' && height > 0 ? height : HOUSE_MESH.usualHighM
    return classifyRings(feature.loadGeometry()).map((rings) => ({
      top,
      rings: rings.map((ring) => ring.flatMap(({ x, y }) => [x / extent, y / extent])),
    }))
  })
}
