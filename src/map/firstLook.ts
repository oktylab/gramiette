import type { MapOptions } from 'maplibre-gl'
import { leanOf, pointOf, sharpnessOf, zoomAt } from '@/map/camera/camera'
import { mapStyle } from '@/map/style/mapStyle'
import { shownArea } from '@/page/atlas/offline/pickedAreas'
import { whereabouts } from '@/page/recording/Whereabouts'
import type { MapView } from './mapView'

export function firstLook(view: MapView): Omit<MapOptions, 'container'> {
  const start = shownArea.now() ?? (view.isLive ? whereabouts.now().place : null)
  return {
    style: mapStyle(view),
    center: start ? pointOf(start) : [0, 25],
    zoom: start ? zoomAt(start) : 1,
    attributionControl: false,
    trackResize: false,
    pitch: leanOf(view),
    maxPitch: 70,
    fadeDuration: 0,
    pixelRatio: sharpnessOf(view),
    canvasContextAttributes: { antialias: true },
  }
}
