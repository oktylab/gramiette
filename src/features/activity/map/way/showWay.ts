import type { Map as Canvas, PaddingOptions } from 'maplibre-gl'
import { MAP_ZOOM } from '@/config/map'
import { leanOf, type MapView } from '@/features/activity/map/mapView'
import { boundsOf } from './wayLines'

// px around it
const EDGE = 44

// All of a way, as near as it fits. False when there is none.
export function showWay(canvas: Canvas, view: MapView, padding: PaddingOptions, duration: number): boolean {
  const bounds = view.track && boundsOf(view.track)
  if (!bounds) return false
  canvas.setPadding(padding)
  canvas.fitBounds(bounds, { pitch: leanOf(view), bearing: 0, padding: EDGE, maxZoom: MAP_ZOOM.closest, duration })
  return true
}
