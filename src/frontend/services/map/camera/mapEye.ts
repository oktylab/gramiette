import { type Map as Canvas, MercatorCoordinate } from 'maplibre-gl'
import { MAP_CAMERA, MAP_EYE } from '@/frontend/config/map/mapCamera'
import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { lonNear } from '@/frontend/utils/map/mapSquare'
import { DEGREE } from '@/shared/config/system/units'
import type { LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const eyeOf = (map: Canvas): number =>
  map.getCanvas().clientHeight / 2 / Math.tan((map.getVerticalFieldOfView() * DEGREE) / 2)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function beforeTheEye(map: Canvas): (place: LinePlace) => boolean {
  const pitch = map.getPitch() * DEGREE
  if (!pitch) return () => true
  const far = eyeOf(map)
  const bearing = map.getBearing() * DEGREE
  const middle = MercatorCoordinate.fromLngLat(map.getCenter())
  const world = MAP_CAMERA.tilePx * 2 ** map.getZoom()
  return ({ lat, lon }) => {
    const { x, y } = MercatorCoordinate.fromLngLat([lon, lat])
    const right = x - middle.x - Math.round(x - middle.x)
    const ahead = (right * Math.sin(bearing) - (y - middle.y) * Math.cos(bearing)) * world
    return far + ahead * Math.sin(pitch) > far * MAP_EYE.nearestShare
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function screenOf(map: Canvas): (place: LinePlace) => UiPoint {
  const { lng } = map.getCenter()
  return ({ lat, lon }) => map.project([lonNear(lon, lng), lat])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const flatOf = (lean: number): number => Math.max(MAP_EYE.flattestShare, Math.cos(lean * DEGREE))
