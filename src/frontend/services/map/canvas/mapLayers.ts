import type { Map as Canvas } from 'maplibre-gl'
import { MAP_STYLE } from '@/frontend/config/map/mapLook'
import type { MapAreas } from '@/frontend/services/map/areas/MapAreas'
import type { MapGroundLayer } from '@/frontend/services/map/ground/MapGroundLayer'
import type { MapHouseLayer } from '@/frontend/services/map/houses/MapHouseLayer'
import { addLayerOnce } from '@/frontend/services/map/style/mapAddOnce'
import { drawFiner } from './mapSharpness'
import type { MapView } from '@/frontend/schemas/map/mapView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface OurLayers {
  areas: MapAreas
  houses: MapHouseLayer
  ground: MapGroundLayer
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function addLayers(canvas: Canvas, view: MapView, { areas, houses, ground }: OurLayers): void {
  const { is3d, hasNames, hasHouses, theme, fine } = view
  const names = hasNames ? MAP_STYLE.firstName : undefined
  areas.draw(theme, names)
  if (!is3d) return
  drawFiner(canvas, fine.groundSharpness)
  houses.theme = theme
  const layers = [...(hasHouses ? [houses.shade, houses] : []), ground]
  for (const layer of layers) addLayerOnce(canvas, layer, names)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const isRestyled = (before: MapView, view: MapView): boolean =>
  (['theme', 'is3d', 'hasNames', 'hasHouses'] as const).some((key) => view[key] !== before[key]) ||
  view.fine.groundSharpness !== before.fine.groundSharpness
