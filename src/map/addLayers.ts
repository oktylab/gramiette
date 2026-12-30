import type { Map as Canvas } from 'maplibre-gl'
import { isFineChanged } from '@/config/mapFine'
import type { AreasOnMap } from '@/map/areas/AreasOnMap'
import type { GroundLayer } from '@/map/ground/GroundLayer'
import type { HouseLayer } from '@/map/houses/HouseLayer'
import { FIRST_NAME } from '@/map/style/expressions'
import { drawFiner } from '@/map/style/sharpness'
import type { MapView } from './mapView'

const LOOKS = ['theme', 'is3d', 'hasNames', 'hasHouses'] as const

interface OurLayers {
  areas: AreasOnMap
  houses: HouseLayer
  ground: GroundLayer
}

export function addLayers(canvas: Canvas, view: MapView, { areas, houses, ground }: OurLayers): void {
  const { is3d, hasNames, hasHouses, theme, fine } = view
  const names = hasNames ? FIRST_NAME : undefined
  areas.draw(theme, names)
  if (!is3d) return
  drawFiner(canvas, fine.groundSharpness)
  houses.theme = theme
  const layers = [...(hasHouses ? [houses.shade, houses] : []), ground]
  for (const layer of layers) canvas.addLayer(layer, names)
}

export const isRestyled = (before: MapView, view: MapView): boolean =>
  LOOKS.some((key) => view[key] !== before[key]) || isFineChanged(before.fine, view.fine, 'groundSharpness')
