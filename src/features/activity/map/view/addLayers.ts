import type { Map as Canvas } from 'maplibre-gl'
import type { AreasOnMap } from '@/features/activity/map/area/onMap/AreasOnMap'
import type { GroundLayer } from '@/features/activity/map/way/ground/GroundLayer'
import type { HouseLayer } from '@/features/activity/map/houses/HouseLayer'
import type { MapView } from '@/features/activity/map/mapView'
import { drawFiner } from '@/features/activity/map/style/groundSharpness'
import { FIRST_NAME } from '@/features/activity/map/style/mapNames'

interface OurLayers {
  areas: AreasOnMap
  houses: HouseLayer
  ground: GroundLayer
}

// What we draw ourselves, into a new style and under its names.
export function addLayers(canvas: Canvas, view: MapView, { areas, houses, ground }: OurLayers): void {
  const { is3d, hasNames, hasHouses, theme, fine } = view
  const names = hasNames ? FIRST_NAME : undefined
  areas.draw(theme, names)
  if (!is3d) return void canvas.addLayer(areas.fog, names)
  drawFiner(canvas, fine.groundSharpness)
  houses.theme = theme
  const layers = [...(hasHouses ? [houses.shade, houses] : []), areas.fog, ground]
  for (const layer of layers) canvas.addLayer(layer, names)
}
