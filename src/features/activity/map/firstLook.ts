import type { MapOptions } from 'maplibre-gl'
import { whereabouts } from '@/page/recording/Whereabouts'
import { zoomAt } from './area/areaZoom'
import { mapStyle } from './mapStyle'
import { leanOf, type MapView, pointOf } from './mapView'

// How a new map begins: where somebody is, or far away until there is a way to show.
export function firstLook(view: MapView): Omit<MapOptions, 'container'> {
  const start = view.isLive ? whereabouts.now().place : null
  return {
    style: mapStyle(view),
    center: start ? pointOf(start) : [0, 25],
    zoom: start ? zoomAt(start) : 1,
    attributionControl: false,
    pitch: leanOf(view),
    maxPitch: 70,
    fadeDuration: 0,
    // finer than this nobody sees it, and it costs twice the battery
    pixelRatio: Math.min(2, window.devicePixelRatio),
    // soft edges on the houses
    canvasContextAttributes: { antialias: true },
  }
}
