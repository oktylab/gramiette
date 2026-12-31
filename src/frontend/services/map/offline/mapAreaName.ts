import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import { MAP_ZOOM } from '@/frontend/config/map/map'
import { mapTileStore } from '@/frontend/services/map/tiles/MapTileStore'
import { squareAt } from '@/frontend/utils/map/mapSquare'
import { metresBetween, type LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function mapAreaName(place: LinePlace): Promise<string> {
  const square = squareAt(place, MAP_ZOOM.names)
  const layer = new VectorTile(new PbfReader(await mapTileStore.loadAnywhere('ways', square))).layers.place
  if (!layer) return ''
  const towns = Array.from({ length: layer.length }, (_, i) => layer.feature(i)).flatMap((feature) => {
    const { class: kind, name, 'name:latin': latin } = feature.properties
    const [lon = 0, lat = 0] = pointOf(feature.toGeoJSON(square.x, square.y, square.z).geometry)
    if (typeof kind !== 'string' || !['city', 'town', 'village', 'suburb'].includes(kind)) return []
    return [{ name: String(latin ?? name ?? ''), far: metresBetween(place, { lat, lon }) }]
  })
  return towns.toSorted((a, b) => a.far - b.far)[0]?.name ?? ''
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const pointOf = (geometry: GeoJSON.Geometry): number[] => (geometry.type === 'Point' ? geometry.coordinates : [])
