import { type Map as Canvas, MercatorCoordinate } from 'maplibre-gl'
import type { Place } from '@/rules/activity/distance'

// px of the whole world at zoom 0
const WORLD = 512
const AROUND_M = 40_075_016
const DEGREE = Math.PI / 180
// Nearer to the eye than this share of the way to the middle, a place is beside the camera or behind it.
const NEAREST = 0.1

// What lies behind the camera of a leaning map would be drawn upside down.
export function beforeTheEye(map: Canvas): (place: Place) => boolean {
  const pitch = map.getPitch() * DEGREE
  if (!pitch) return () => true
  const far = map.getCanvas().clientHeight / 2 / Math.tan((map.getVerticalFieldOfView() * DEGREE) / 2)
  const bearing = map.getBearing() * DEGREE
  const middle = MercatorCoordinate.fromLngLat(map.getCenter())
  const world = WORLD * 2 ** map.getZoom()
  return ({ lat, lon }) => {
    const { x, y } = MercatorCoordinate.fromLngLat([lon, lat])
    const ahead = ((x - middle.x) * Math.sin(bearing) - (y - middle.y) * Math.cos(bearing)) * world
    return far + ahead * Math.sin(pitch) > far * NEAREST
  }
}

export const metresPerPx = (map: Canvas, { lat }: Place): number =>
  (AROUND_M * Math.cos(lat * DEGREE)) / (WORLD * 2 ** map.getZoom())
