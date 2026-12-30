import type { Map as Canvas, MapGeoJSONFeature, PointLike } from 'maplibre-gl'
import { TOWN_NAMES } from '@/features/activity/map/style/mapNames'
import type { Place } from '@/rules/activity/distance'

export interface Town extends Place {
  name: string
  /** the lower, the larger */
  rank: number
}

// px around a finger in which it still means a name
const REACH = 14

// The towns whose names can be read on the map, or only those under a finger, the largest first.
export function townsOn(canvas: Canvas, finger?: { x: number; y: number }): Town[] {
  if (!canvas.getLayer(TOWN_NAMES)) return []
  const box: [PointLike, PointLike] | undefined = finger && [
    [finger.x - REACH, finger.y - REACH],
    [finger.x + REACH, finger.y + REACH],
  ]
  return canvas
    .queryRenderedFeatures(box, { layers: [TOWN_NAMES] })
    .flatMap((feature) => {
      const { geometry, properties } = feature
      if (geometry.type !== 'Point') return []
      const [lon = 0, lat = 0] = geometry.coordinates
      return [{ lat, lon, name: String(properties['name:latin'] ?? properties.name ?? ''), rank: rankOf(feature) }]
    })
    .toSorted((a, b) => a.rank - b.rank)
}

const rankOf = ({ properties }: MapGeoJSONFeature): number =>
  Number(properties.rank ?? 99) + (properties.class === 'city' ? 0 : 100)
