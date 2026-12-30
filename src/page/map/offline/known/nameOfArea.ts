import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import { NAMES_ZOOM } from '@/config/offlineMap'
import { squareAt } from '@/page/map/square'
import { tileStore } from '@/page/map/tiles/tileStore'
import { type Place, metresBetween } from '@/rules/activity/distance'

const TOWNS = ['city', 'town', 'village', 'suburb']

// What a place is called: the nearest town or village.
export async function nameOfArea(place: Place): Promise<string> {
  const square = squareAt(place, NAMES_ZOOM)
  const layer = new VectorTile(new PbfReader(await tileStore.loadAnywhere('ways', square))).layers.place
  if (!layer) return ''
  const towns = Array.from({ length: layer.length }, (_, i) => layer.feature(i)).flatMap((feature) => {
    const { class: kind, name, 'name:latin': latin } = feature.properties
    const [lon = 0, lat = 0] = pointOf(feature.toGeoJSON(square.x, square.y, square.z).geometry)
    if (typeof kind !== 'string' || !TOWNS.includes(kind)) return []
    return [{ name: String(latin ?? name ?? ''), far: metresBetween(place, { lat, lon }) }]
  })
  return towns.toSorted((a, b) => a.far - b.far)[0]?.name ?? ''
}

const pointOf = (geometry: GeoJSON.Geometry): number[] => (geometry.type === 'Point' ? geometry.coordinates : [])
