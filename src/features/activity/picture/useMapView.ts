import { useMemo } from 'react'
import type { MapTheme } from '@/config/map'
import type { Scale } from '@/features/activity/line/LineScale'
import { useLineTells } from '@/features/activity/line/useLineTells'
import type { Room } from '@/features/activity/panel/PanelLayout'
import type { Again, Bendable, MapView, ShownWay, Stretch, Unsure, WayTouch } from '@/map/mapView'
import type { LineShows } from '@/page/atlas/choices'
import type { Place } from '@/rules/activity/line/line'
import { useMapLooks } from './useMapLooks'
import { NO_PARTS, NO_RAW, NOTHING, TOP } from './viewAhead'

export interface PictureOf {
  room: Room
  way: ShownWay | null
  at?: Place | null
  again?: Again | null | undefined
  unsure?: Unsure | null | undefined
  marked?: Stretch | null
  focus?: Place[] | null
  bendable?: Bendable | null
  touch?: WayTouch | null
  isLive?: boolean
  began?: number | null
}

interface Viewed {
  view: MapView
  line: LineShows
  theme: MapTheme
  scale: Scale | null
}

export function useMapView(picture: PictureOf): Viewed {
  const { room, way, again = null, unsure = null, isLive, ...rest } = { ...NOTHING, ...picture }
  const { at, marked, focus, bendable, touch, began } = rest
  const isEdited = !!touch
  const looks = useMapLooks(isEdited)
  const line = isEdited ? 'plain' : looks.line
  const { marks, levels, scale } = useLineTells(way, {
    shows: line,
    isLive,
    began: isEdited ? null : began,
  })
  const { covered } = room
  const { track = null, parts = NO_PARTS } = way ?? {}
  const raw = (looks.hasRaw && way?.raw) || NO_RAW
  const onIt = useMemo(() => ({ track, parts, raw, marks, levels, again }), [track, parts, raw, marks, levels, again])
  const view = useMemo(() => {
    const { theme, right, is3d, hasNames, hasHouses, fine } = looks
    return {
      ...onIt,
      theme,
      hasNames,
      hasHouses,
      fine,
      covered: { top: TOP, bottom: covered, right },
      marked,
      focus,
      bendable,
      touch,
      at,
      unsure,
      isLive,
      isEdited,
      is3d: is3d && !isEdited,
    }
  }, [looks, onIt, covered, marked, focus, bendable, touch, at, unsure, isLive, isEdited])
  return { view, line, theme: looks.theme, scale }
}
