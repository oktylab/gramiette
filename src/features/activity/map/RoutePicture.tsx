'use client'
import dynamic from 'next/dynamic'
import { type ReactElement, type ReactNode, useMemo, useSyncExternalStore } from 'react'
import { MAP_CREDITS } from '@/config/map'
import type { Track } from '@/domain/activity'
import type { Room } from '@/features/activity/panel/Layout'
import { useWide } from '@/page/app/useWide'
import { mapChoices } from '@/page/map/choices'
import { whereabouts } from '@/page/recording/Whereabouts'
import { useStoredValue } from '@/page/storage/useStoredValue'
import type { Place } from '@/rules/activity/distance'
import { useMapTheme } from './useMapTheme'
import type { Unsure } from './WayDrawing'
import type { Stretch } from './wayLines'

// A megabyte that only somebody who opens a map needs.
const MapCanvas = dynamic(async () => (await import('./MapCanvas')).MapCanvas, { ssr: false })

// px at the top for the status bar and a button.
const TOP = 60
const PANEL_WIDE = 420

const hasPlace = (): boolean => !!whereabouts.now().place
const never = (): (() => void) => () => undefined

interface RoutePictureProps {
  room: Room
  track: Pick<Track, 'lat' | 'lon' | 'after'> | null
  /** the dot on a way that was gone; on a live map it is where the phone is */
  at?: Place | null
  /** what is recorded and may still be wrong */
  unsure?: Unsure | null
  marked?: Stretch | null
  isLive?: boolean
  /** in its place while no place is known: the sea would be the first thing somebody sees */
  empty: ReactNode
}

export function RoutePicture(props: RoutePictureProps): ReactElement {
  const { room, track, at = null, unsure = null, marked = null, isLive = false, empty } = props
  const { is3d, hasNames, turns, ink } = useStoredValue(mapChoices)
  const theme = useMapTheme(ink)
  const isWide = useWide()
  const isPlaced = useSyncExternalStore(isLive ? whereabouts.subscribe : never, hasPlace, () => false)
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
      turns,
    }),
    [theme, covered, isWide, track, marked, at, unsure, isLive, is3d, hasNames, turns],
  )
  const isKnown = isLive ? isPlaced : !!track
  if (!isKnown) return <>{empty}</>
  return (
    <>
      <MapCanvas view={view} />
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
