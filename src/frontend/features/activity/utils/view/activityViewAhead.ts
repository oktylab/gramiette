import { ACTIVITY_VIEW } from '@/frontend/features/activity/config/activityMap'
import type { MapView } from '@/frontend/schemas/map/mapView'
import type { ActivityMapLooks } from '@/frontend/features/activity/hooks/map/useActivityMapLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityViewAhead({ right, ...looks }: ActivityMapLooks, high: number): MapView {
  return {
    ...ACTIVITY_VIEW.nothing,
    ...ACTIVITY_VIEW.noWay,
    ...looks,
    covered: { top: ACTIVITY_VIEW.topPx, bottom: right ? 0 : Math.round(high * 0.5), right },
    track: null,
    marks: [],
    levels: null,
    isLive: true,
    isEdited: false,
  }
}
