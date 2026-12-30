'use client'
import { type ReactElement, useMemo, useSyncExternalStore } from 'react'
import { MAP_CREDITS } from '@/config/map'
import type { Track } from '@/domain/activity'
import type { Room } from '@/features/activity/panel/Layout'
import { neverChanges } from '@/page/app/neverChanges'
import { useWide } from '@/page/app/useWide'
import { mapChoices } from '@/page/map/choices'
import { fineMap } from '@/page/map/fineMap'
import { whereabouts } from '@/page/recording/Whereabouts'
import { useStoredValue } from '@/page/storage/useStoredValue'
import type { Place } from '@/rules/activity/distance'
import { LazyMapCanvas } from './LazyMapCanvas'
import { useMapTheme } from '@/features/activity/map/style/useMapTheme'
import type { Unsure } from './way/WayDrawing'
import type { Stretch } from './way/wayLines'
import { PANEL_WIDE, TOP } from './RoutePicture.const'
import { hasPlace } from './here/hasPlace'
import { isPlaceOff } from './here/isPlaceOff'
import { Looking } from './Looking'
import { PlaceOff } from './PlaceOff'

const never = (): boolean => false

interface RoutePictureProps {
  room: Room
  track: Pick<Track, 'lat' | 'lon' | 'after'> | null
  /** the dot on a way that was gone; on a live map it is where the phone is */
  at?: Place | null
  /** what is recorded and may still be wrong */
  unsure?: Unsure | null
  marked?: Stretch | null
  isLive?: boolean
  /** offers the maps of the places around: before somebody goes, and not over their way */
  offersMaps?: boolean
}

export function RoutePicture(props: RoutePictureProps): ReactElement {
  const { room, track, at = null, unsure = null, marked = null, isLive = false, offersMaps = false } = props
  const { is3d, hasNames, hasHouses, ink } = useStoredValue(mapChoices)
  const fine = useStoredValue(fineMap)
  const theme = useMapTheme(ink)
  const isWide = useWide()
  const isPlaced = useSyncExternalStore(isLive ? whereabouts.subscribe : neverChanges, hasPlace, () => false)
  const isOff = useSyncExternalStore(isLive ? whereabouts.subscribe : neverChanges, isLive ? isPlaceOff : never, never)
  const { covered } = room
  // An object that stays the same while nothing changed, so that the map is not moved for nothing.
  const view = useMemo(
    () => ({
      theme,
      covered: { top: TOP, bottom: covered, right: isWide ? PANEL_WIDE : 0 },
      track,
      marked,
      at,
      unsure,
      isLive,
      is3d,
      hasNames,
      hasHouses,
      fine,
    }),
    [theme, covered, isWide, track, marked, at, unsure, isLive, is3d, hasNames, hasHouses, fine],
  )
  const isKnown = isLive ? isPlaced : !!track
  const off = isOff && <PlaceOff />
  // the sea would be the first thing somebody sees
  if (!isKnown) return <>{off || <Looking />}</>
  return (
    <>
      <LazyMapCanvas view={view} offersMaps={offersMaps} />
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
