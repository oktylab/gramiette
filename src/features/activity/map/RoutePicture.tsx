'use client'
import { type ReactElement, type ReactNode, useSyncExternalStore } from 'react'
import { neverChanges } from '@/page/app/neverChanges'
import { whereabouts } from '@/page/recording/Whereabouts'
import { hasPlace } from './here/hasPlace'
import { isPlaceOff } from './here/isPlaceOff'
import { LazyMapCanvas } from './LazyMapCanvas'
import { LineChooser } from './line/LineChooser'
import { Looking } from './Looking'
import { MapCredit } from './MapCredit'
import { PlaceOff } from './PlaceOff'
import { type PictureOf, useMapView } from './useMapView'

interface RoutePictureProps extends PictureOf {
  /** on the card, where else the inks of the line are told */
  onCard?: ReactNode
}

export function RoutePicture({ onCard, ...picture }: RoutePictureProps): ReactElement {
  const { way, again, isLive = false } = picture
  const isNow = isLive && !again
  const { view, line, theme, scale } = useMapView(picture)
  const isPlaced = useSyncExternalStore(isNow ? whereabouts.subscribe : neverChanges, hasPlace, () => false)
  const isOff = useSyncExternalStore(isNow ? whereabouts.subscribe : neverChanges, isPlaceOff, isPlaceOff)
  const isKnown = isNow ? isPlaced : !!again || !!view.track
  const off = isNow && isOff && <PlaceOff />
  // the sea would be the first thing somebody sees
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
