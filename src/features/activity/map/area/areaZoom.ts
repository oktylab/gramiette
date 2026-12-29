import { MAP_ZOOM } from '@/config/map'
import { AREA } from '@/config/offlineMap'
import { areaAround } from '@/page/map/offline/area'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import type { Place } from '@/rules/activity/distance'

// px of a square on the screen of a small phone, and of one tile of the map
const SEEN = 270
const TILE = 512

// How near the map comes to a place: close, or so far that the whole square is seen that would be downloaded.
export function zoomAt(place: Place): number {
  if (offlineMaps.has(place)) return MAP_ZOOM.here
  return AREA.zoom + Math.log2(SEEN / (areaAround(place).across * TILE))
}
