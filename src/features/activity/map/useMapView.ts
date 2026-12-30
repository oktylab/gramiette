import { useMemo } from 'react'
import type { Room } from '@/features/activity/panel/Layout'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import type { LineShows } from '@/page/map/choices'
import type { Place } from '@/rules/activity/distance'
import type { Scale } from './line/LineScale'
import type { MapView, WayTouch } from './mapView'
import { useLineTells } from './line/useLineTells'
import { useMapLooks } from './view/useMapLooks'
import type { Bendable } from './way/points/Handles'
import type { ShownWay } from './way/shownWay'
import type { Unsure } from './way/drawHere'
import type { Again } from './way/WayDrawing'
import type { Stretch } from './way/lines/wayLines'
import { NO_PARTS, NO_RAW, NOTHING, TOP } from './useMapView.const'

export interface PictureOf {
  room: Room
  way: ShownWay | null
  /** the dot on a way that was gone; on a live map it is where the phone is */
  at?: Place | null
  /** it goes again: the dot is where the phone was then, and not where it is */
  again?: Again | null | undefined
  /** what is recorded and may still be wrong */
  unsure?: Unsure | null | undefined
  marked?: Stretch | null
  /** a part of the way that is looked at closely, and its line, which can be bent */
  focus?: Place[] | null
  bendable?: Bendable | null
  touch?: WayTouch | null
  isLive?: boolean
  /** when it was recorded, in milliseconds, once it is over */
  began?: number | null
}

interface Viewed {
  view: MapView
  line: LineShows
  theme: MapTheme
  scale: Scale | null
}

// All that the map shows, and what the line on it says.
export function useMapView(picture: PictureOf): Viewed {
  const { room, way, again = null, unsure = null, isLive, ...rest } = { ...NOTHING, ...picture }
  const { at, marked, focus, bendable, touch, began } = rest
  // whoever edits a way sees it as its strip in the card is drawn, and from above, so that a finger is where it seems to be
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
  // An object that stays the same while nothing changed, so that the map is not moved for nothing.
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
