import { NO_PARTS, NOTHING, TOP } from '@/features/activity/map/RoutePicture.const'
import type { MapView } from '@/features/activity/map/mapView'
import type { MapLooks } from '@/features/activity/map/view/useMapLooks'

// About what the panel covers of a phone. The real one moves the map by the rest.
const PANEL = 0.5

// The map of the page that somebody opens first: where the phone was last, and no way yet.
export function viewAhead({ right, ...looks }: MapLooks, high: number): MapView {
  return {
    ...NOTHING,
    ...looks,
    covered: { top: TOP, bottom: right ? 0 : Math.round(high * PANEL), right },
    track: null,
    parts: NO_PARTS,
    marks: [],
    levels: null,
    isLive: true,
    isEdited: false,
  }
}
