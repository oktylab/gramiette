'use client'
import dynamic from 'next/dynamic'
import { type ReactElement, type ReactNode, useMemo } from 'react'
import { MAP_CREDITS } from '@/config/map'
import type { Track } from '@/domain/activity'
import type { Room } from '@/features/activity/panel/Layout'
import { useWide } from '@/page/app/useWide'
import { mapChoices } from '@/page/map/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { headingOf } from '@/rules/activity/headingOf'
import type { Place } from '@/rules/activity/distance'
import { useLastPlace } from './useLastPlace'
import { useMapTheme } from './useMapTheme'
import type { Stretch } from './wayLines'

// A megabyte that only somebody who opens a map needs.
const MapCanvas = dynamic(async () => (await import('./MapCanvas')).MapCanvas, { ssr: false })

// px at the top for the status bar and a button.
const TOP = 60
const PANEL_WIDE = 420

interface RoutePictureProps {
  room: Room
  track: Pick<Track, 'lat' | 'lon' | 'after'> | null
  /** the dot */
  here: Place | null
  marked?: Stretch | null
  isLive?: boolean
  /** in its place while no place is known: the sea would be the first thing somebody sees */
  empty: ReactNode
}

export function RoutePicture(props: RoutePictureProps): ReactElement {
  const { room, track, here, marked = null, isLive = false, empty } = props
  const { is3d, hasNames, turns, ink } = useStoredValue(mapChoices)
  const theme = useMapTheme(ink)
  const heading = (turns && isLive && track && headingOf(track)) || 0
  const isWide = useWide()
  const last = useLastPlace(isLive ? here : null)
  const { covered } = room
  // An object that stays the same while nothing changed, so that the map is not moved for nothing.
  const view = useMemo(
    () => ({
      theme,
      covered: { top: TOP, bottom: covered, right: isWide ? PANEL_WIDE : 0 },
      track,
      marked,
      at: here,
      isLive,
      is3d,
      hasNames,
      heading,
    }),
    [theme, covered, isWide, track, marked, here, isLive, is3d, hasNames, heading],
  )
  const isKnown = isLive ? !!(here ?? last) : !!track
  if (!isKnown) return <>{empty}</>
  return (
    <>
      <MapCanvas view={view} start={last} />
      <p className="act-credit">
        {MAP_CREDITS.map(({ text, href }) => (
          <a key={href} href={href} target="_blank" rel="noreferrer">
            {text}
          </a>
        ))}
      </p>
    </>
  )
}
