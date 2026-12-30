import { MAP_ZOOM } from '@/config/map'
import { zoomAt } from '@/features/activity/map/area/areaZoom'
import type { MapView } from '@/features/activity/map/mapView'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import type { Place } from '@/rules/activity/distance'

// How near the map comes back to a place: never farther than it is, but for a live one whose map has to be seen whole first.
export function zoomBack(place: Place | null, { isLive, again }: MapView, zoom: number): number {
  const near = place ? zoomAt(place) : MAP_ZOOM.here
  return place && isLive && !again && !offlineMaps.has(place) ? near : Math.max(near, zoom)
}
