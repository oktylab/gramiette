import type { UiSpan } from '@/frontend/schemas/uiShapes'
import { ACTIVITY_VIEW } from '@/frontend/features/activity/config/activityMap'
import type { ActivityScale } from '@/frontend/features/activity/utils/graph/activityLineLevels'
import { useMemo } from 'react'
import type { MapTheme } from '@/frontend/config/map/map'
import { useActivityLineTells } from '@/frontend/features/activity/hooks/map/useActivityLineTells'
import type {
  MapAgain,
  MapBendable,
  MapHeard,
  MapView,
  MapShownWay,
  MapUnsure,
  MapWayTouch,
} from '@/frontend/schemas/map/mapView'
import type { MapLineShows } from '@/frontend/config/map/mapChoices'
import type { RawPlace } from '@/shared/calculations/activity/line/fixes'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import { useActivityMapLooks } from './useActivityMapLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityPictureSource {
  covered: number
  way: MapShownWay | null
  raw?: readonly RawPlace[]
  heard?: readonly MapHeard[] | null
  at?: LinePlace | null
  again?: MapAgain | null
  unsure?: MapUnsure | null
  marked?: UiSpan | null
  focus?: LinePlace[] | null
  bendable?: MapBendable | null
  touch?: MapWayTouch | null
  isLive?: boolean
  began?: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Viewed {
  view: MapView
  line: MapLineShows
  theme: MapTheme
  scale: ActivityScale | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityMapView(picture: ActivityPictureSource): Viewed {
  const { covered, way, raw: places, again, unsure, isLive, ...rest } = { ...ACTIVITY_VIEW.nothing, ...picture }
  const { at, marked, focus, bendable, touch, began } = rest
  const heard = picture.heard ?? ACTIVITY_VIEW.nothing.heard
  const isEdited = !!touch
  const looks = useActivityMapLooks(isEdited)
  const line = isEdited ? 'plain' : looks.line
  const { marks, levels, scale } = useActivityLineTells(way, {
    shows: line,
    isLive,
    began: isEdited ? null : began,
    again,
  })
  const { track = null, parts = ACTIVITY_VIEW.noWay.parts } = way ?? {}
  const raw = looks.hasRaw || picture.heard ? places : ACTIVITY_VIEW.nothing.raw
  const onIt = useMemo(() => ({ track, parts, raw, marks, levels, again }), [track, parts, raw, marks, levels, again])
  const view = useMemo(() => {
    const { theme, right, is3d, hasNames, hasHouses, fine } = looks
    return {
      ...onIt,
      theme,
      hasNames,
      hasHouses,
      fine,
      covered: { top: ACTIVITY_VIEW.topPx, bottom: covered, right },
      marked,
      focus,
      bendable,
      touch,
      at,
      unsure,
      isLive,
      heard,
      isEdited,
      is3d: is3d && !isEdited,
    }
  }, [looks, onIt, covered, marked, focus, bendable, touch, at, unsure, isLive, heard, isEdited])
  return { view, line, theme: looks.theme, scale }
}
