import { type ReactElement, type ReactNode, useSyncExternalStore } from 'react'
import { ActivityMapCredit } from './ActivityMapCredit'
import { ActivityMapLazy } from './ActivityMapLazy'
import { ActivityPlaceButton } from './ActivityPlaceButton'
import { ActivityLineChooser } from './ActivityLineChooser'
import { UiIcon } from '@/frontend/components/ui'
import {
  type ActivityPictureSource,
  useActivityMapView,
} from '@/frontend/features/activity/hooks/map/useActivityMapView'
import { hasPlace, isPlaceOff } from '@/frontend/features/activity/services/activityPlaceState'
import { eventNeverChanges } from '@/frontend/services/events/eventNeverChanges'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityRoutePictureProps extends ActivityPictureSource {
  onCard?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityRoutePicture({ onCard, ...picture }: ActivityRoutePictureProps): ReactElement {
  const { way, again, isLive = false } = picture
  const isNow = isLive && !again
  const { view, line, theme, scale } = useActivityMapView(picture)
  const isPlaced = useSyncExternalStore(
    isNow ? recorderWhereabouts.subscribe : eventNeverChanges,
    hasPlace,
    () => false,
  )
  const isOff = useSyncExternalStore(isNow ? recorderWhereabouts.subscribe : eventNeverChanges, isPlaceOff, isPlaceOff)
  const isKnown = isNow ? isPlaced : !!again || !!view.track
  const off = isNow && isOff && <ActivityPlaceButton />
  if (!isKnown && off) return off
  if (!isKnown)
    return (
      <div className="absolute inset-x-0 top-0 bottom-(--shown) grid place-items-center text-40 text-label-3">
        <UiIcon name="gps" look="seeks" />
      </div>
    )
  return (
    <>
      <ActivityMapLazy view={view} />
      {onCard ?? (way && <ActivityLineChooser shows={line} theme={theme} scale={scale} canChoose={isLive} />)}
      <ActivityMapCredit isReplay={!!onCard} hasButton={isLive && !!way} />
      {off}
    </>
  )
}
