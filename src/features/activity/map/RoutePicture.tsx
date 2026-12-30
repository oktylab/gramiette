'use client'
import { type ReactElement, useMemo, useSyncExternalStore } from 'react'
import { MAP_CREDITS } from '@/config/map'
import type { Room } from '@/features/activity/panel/Layout'
import { neverChanges } from '@/page/app/neverChanges'
import { whereabouts } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/distance'
import { LazyMapCanvas } from './LazyMapCanvas'
import { LineChooser } from './line/LineChooser'
import type { WayTouch } from './mapView'
import { useLineTells } from './line/useLineTells'
import { useMapLooks } from './view/useMapLooks'
import type { Handles } from './way/points/pointHandles'
import type { ShownWay } from './way/shownWay'
import type { Unsure } from './way/drawHere'
import type { Stretch } from './way/lines/wayLines'
import { NO_PARTS, NOTHING, TOP } from './RoutePicture.const'
import { hasPlace } from './here/hasPlace'
import { isPlaceOff } from './here/isPlaceOff'
import { Looking } from './Looking'
import { PlaceOff } from './PlaceOff'

interface RoutePictureProps {
  room: Room
  way: ShownWay | null
  /** the dot on a way that was gone; on a live map it is where the phone is */
  at?: Place | null
  /** what is recorded and may still be wrong */
  unsure?: Unsure | null
  marked?: Stretch | null
  /** a part of the way that is looked at closely, and its points */
  focus?: Place[] | null
  handles?: Handles | null
  touch?: WayTouch | null
  isLive?: boolean
  /** offers the maps of the places around: before somebody goes, and not over their way */
  offersMaps?: boolean
}

export function RoutePicture(props: RoutePictureProps): ReactElement {
  const { room, way, at, unsure, marked, focus, handles, touch, isLive, offersMaps } = { ...NOTHING, ...props }
  const { line, right, theme, is3d, hasNames, hasHouses, fine } = useMapLooks()
  const isPlaced = useSyncExternalStore(isLive ? whereabouts.subscribe : neverChanges, hasPlace, () => false)
  const isOff = useSyncExternalStore(isLive ? whereabouts.subscribe : neverChanges, isPlaceOff, () => false)
  const { marks, levels, scale } = useLineTells(way, line, isLive)
  const { covered } = room
  const { track = null, parts = NO_PARTS } = way ?? {}
  // An object that stays the same while nothing changed, so that the map is not moved for nothing.
  const view = useMemo(
    () => ({
      theme,
      covered: { top: TOP, bottom: covered, right },
      track,
      parts,
      marks,
      levels,
      marked,
      focus,
      handles,
      touch,
      at,
      unsure,
      isLive,
      is3d,
      hasNames,
      hasHouses,
      fine,
    }),
    [
      theme,
      covered,
      right,
      track,
      parts,
      marks,
      levels,
      marked,
      focus,
      handles,
      touch,
      at,
      unsure,
      isLive,
      is3d,
      hasNames,
      hasHouses,
      fine,
    ],
  )
  const isKnown = isLive ? isPlaced : !!track
  const off = isLive && isOff && <PlaceOff />
  // the sea would be the first thing somebody sees
  if (!isKnown) return <>{off || <Looking />}</>
  return (
    <>
      <LazyMapCanvas view={view} offersMaps={offersMaps} />
      {way && <LineChooser shows={line} theme={theme} scale={scale} />}
      <p className="act-credit">
        {MAP_CREDITS.map(({ text, href }) => (
          <a key={href} href={href} target="_blank" rel="noreferrer">
            {text}
          </a>
        ))}
      </p>
      {off}
    </>
  )
}
