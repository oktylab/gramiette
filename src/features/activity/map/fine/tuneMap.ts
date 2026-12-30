import type { Map as Canvas, StyleSpecification } from 'maplibre-gl'
import type { FineKey, MapFine } from '@/config/mapFine'
import { MAP_FINE } from '@/config/mapFine'
import { drawFiner } from '@/features/activity/map/style/groundSharpness'
import { mapStyle, terrainOf } from '@/features/activity/map/style/mapStyle'
import { leanOf, type MapView } from '@/features/activity/map/mapView'

// The lens of the library, which the first value of ours stands for.
const USUAL_LENS = 36.87

// Finer than the phone nobody sees it, and more than 2 costs twice the battery: only somebody who asks for it gets it.
export const sharpnessOf = ({ fine }: MapView): number =>
  fine.sharpness === MAP_FINE.sharpness.first ? Math.min(fine.sharpness, window.devicePixelRatio) : fine.sharpness

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function setLens(canvas: Canvas, { fine }: MapView): void {
  canvas.setVerticalFieldOfView(fine.lens === MAP_FINE.lens.first ? USUAL_LENS : fine.lens)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the library draws, changed in place: nothing is loaded and nothing blinks.
export function tuneMap(canvas: Canvas, before: MapView, view: MapView): void {
  const isNew = (key: FineKey): boolean => isChanged(before.fine, view.fine, key)
  tuneLayers(canvas, mapStyle(before), mapStyle(view))
  if (isNew('relief') && view.is3d) {
    canvas.setTerrain(terrainOf(view))
    drawFiner(canvas, view.fine.groundSharpness)
  }
  if (isNew('lens')) setLens(canvas, view)
  if (isNew('tilt')) canvas.jumpTo({ pitch: leanOf(view) })
  if (isNew('sharpness')) canvas.setPixelRatio(sharpnessOf(view))
  canvas.triggerRepaint()
}

export const isChanged = (before: MapFine, now: MapFine, key: FineKey): boolean => before[key] !== now[key]

interface Tunable {
  setPaintProperty: (layer: string, name: string, value: unknown) => void
  setLayoutProperty: (layer: string, name: string, value: unknown) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tuneLayers(canvas: Canvas, before: StyleSpecification, now: StyleSpecification): void {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the names come out of a style that has its types
  const layers = canvas as Tunable
  for (const layer of now.layers) {
    const old = before.layers.find(({ id }) => id === layer.id)
    if (!old || !canvas.style.getLayer(layer.id)) continue
    for (const [name, value] of changesIn(old.paint, layer.paint)) layers.setPaintProperty(layer.id, name, value)
    for (const [name, value] of changesIn(old.layout, layer.layout)) layers.setLayoutProperty(layer.id, name, value)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function changesIn(old: object = {}, now: object = {}): [string, unknown][] {
  const written = new Map(Object.entries(old).map(([name, value]) => [name, JSON.stringify(value)]))
  return Object.entries(now).filter(([name, value]) => written.get(name) !== JSON.stringify(value))
}
