import { type Map as Canvas, MercatorCoordinate } from 'maplibre-gl'
import { DEGREE } from '@/domain/units'
import type { Place } from '@/rules/activity/line/line'

const WORLD = 512

const NEAREST = 0.1

const FLATTEST = 0.45

export const eyeOf = (map: Canvas): number =>
  map.getCanvas().clientHeight / 2 / Math.tan((map.getVerticalFieldOfView() * DEGREE) / 2)

export function beforeTheEye(map: Canvas): (place: Place) => boolean {
  const pitch = map.getPitch() * DEGREE
  if (!pitch) return () => true
  const far = eyeOf(map)
  const bearing = map.getBearing() * DEGREE
  const middle = MercatorCoordinate.fromLngLat(map.getCenter())
  const world = WORLD * 2 ** map.getZoom()
  return ({ lat, lon }) => {
    const { x, y } = MercatorCoordinate.fromLngLat([lon, lat])
    const ahead = ((x - middle.x) * Math.sin(bearing) - (y - middle.y) * Math.cos(bearing)) * world
    return far + ahead * Math.sin(pitch) > far * NEAREST
  }
}

export const flatOf = (lean: number): number => Math.max(FLATTEST, Math.cos(lean * DEGREE))
