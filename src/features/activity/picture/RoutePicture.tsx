'use client'
import { type ReactElement, type ReactNode, useSyncExternalStore } from 'react'
import { LineChooser } from '@/features/activity/line/LineChooser'
import { neverChanges } from '@/page/app/neverChanges'
import { shownArea } from '@/page/atlas/offline/pickedAreas'
import { isPlaceOff } from '@/page/recording/placeState'
import { whereabouts } from '@/page/recording/Whereabouts'
import { LazyMapCanvas } from './LazyMapCanvas'
import { Looking } from './Looking'
import { MapCredit } from './MapCredit'
import { PlaceOff } from './PlaceOff'
import { type PictureOf, useMapView } from './useMapView'

interface RoutePictureProps extends PictureOf {
  onCard?: ReactNode
}

const hasPlace = (): boolean => !!(whereabouts.now().place ?? shownArea.now())

export function RoutePicture({ onCard, ...picture }: RoutePictureProps): ReactElement {
  const { way, again, isLive = false } = picture
  const isNow = isLive && !again
  const { view, line, theme, scale } = useMapView(picture)
  const isPlaced = useSyncExternalStore(isNow ? whereabouts.subscribe : neverChanges, hasPlace, () => false)
  const isOff = useSyncExternalStore(isNow ? whereabouts.subscribe : neverChanges, isPlaceOff, isPlaceOff)
  const isKnown = isNow ? isPlaced : !!again || !!view.track
  const off = isNow && isOff && <PlaceOff />
  if (!isKnown) return <>{off || <Looking />}</>
  return (
    <>
      <LazyMapCanvas view={view} />
      {onCard ?? (way && <LineChooser shows={line} theme={theme} scale={scale} canChoose={isLive} />)}
      <MapCredit />
      {off}
    </>
  )
}
