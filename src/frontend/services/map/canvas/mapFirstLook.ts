import type { MapOptions } from 'maplibre-gl'
import { tiltOf, pointOf, sharpnessOf, zoomAt } from '@/frontend/services/map/camera/mapCamera'
import { mapStyle } from '@/frontend/services/map/style/mapStyle'
import { mapPicked } from '@/frontend/services/map/offline/MapPicked'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'
import type { MapView } from '@/frontend/schemas/map/mapView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapFirstLook(view: MapView): Omit<MapOptions, 'container'> {
  const start = mapPicked.shown.now() ?? (view.isLive ? recorderWhereabouts.now().place : null)
  return {
    style: mapStyle(view),
    center: start ? pointOf(start) : [0, 25],
    zoom: start ? zoomAt(start) : 1,
    attributionControl: false,
    trackResize: false,
    pitch: tiltOf(view),
    maxPitch: 70,
    fadeDuration: 0,
    pixelRatio: sharpnessOf(view),
    canvasContextAttributes: { antialias: true },
  }
}
