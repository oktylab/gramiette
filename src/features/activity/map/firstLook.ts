import type { MapOptions } from 'maplibre-gl'
import { shownArea } from '@/page/map/offline/shownArea'
import { whereabouts } from '@/page/recording/Whereabouts'
import { zoomAt } from './area/areaZoom'
import { mapStyle } from '@/features/activity/map/style/mapStyle'
import { sharpnessOf } from './fine/tuneMap'
import { leanOf, type MapView, pointOf } from './mapView'

// How a new map begins: where somebody is, or far away until there is a way to show.
export function firstLook(view: MapView): Omit<MapOptions, 'container'> {
  const start = shownArea.now() ?? (view.isLive ? whereabouts.now().place : null)
  return {
    style: mapStyle(view),
    center: start ? pointOf(start) : [0, 25],
    zoom: start ? zoomAt(start) : 1,
    attributionControl: false,
    // it follows its box in a way of its own
    trackResize: false,
    pitch: leanOf(view),
    maxPitch: 70,
    fadeDuration: 0,
    pixelRatio: sharpnessOf(view),
    // soft edges on the houses
    canvasContextAttributes: { antialias: true },
  }
}
