import { classifyRings, VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'

// Of a house whose height nobody wrote down.
const USUAL_M = 6

export interface Corner {
  /** shares of the tile */
  x: number
  y: number
}

export interface House {
  /** the outer wall first, then those of its yards, which turn the other way */
  rings: Corner[][]
  /** metres above its ground */
  top: number
}

// The houses of one tile. One that is drawn a second time in parts is left out, or both would shine through each other.
export function housesOf(tile: ArrayBuffer): House[] {
  const layer = tile.byteLength ? new VectorTile(new PbfReader(tile)).layers.building : undefined
  if (!layer) return []
  const { extent } = layer
  return Array.from({ length: layer.length }, (_, i) => layer.feature(i)).flatMap((feature) => {
    const { render_height: height, hide_3d: isHidden } = feature.properties
    if (isHidden) return []
    const top = typeof height === 'number' && height > 0 ? height : USUAL_M
    return classifyRings(feature.loadGeometry()).map((rings) => ({
      top,
      rings: rings.map((ring) => ring.map(({ x, y }) => ({ x: x / extent, y: y / extent }))),
    }))
  })
}
