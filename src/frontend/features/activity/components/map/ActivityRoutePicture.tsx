import { type ReactElement, useSyncExternalStore } from 'react'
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
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityRoutePictureProps extends ActivityPictureSource {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityRoutePicture(picture: ActivityRoutePictureProps): ReactElement {
  const { way, again, isLive = false } = picture
  const isNow = isLive && !again
  const { view, line, theme, scale } = useActivityMapView(picture)
  const isPlaced = useSyncExternalStore(recorderWhereabouts.subscribe, hasPlace, () => false)
  const isOff = useSyncExternalStore(recorderWhereabouts.subscribe, isPlaceOff, isPlaceOff)
  const isKnown = isNow ? isPlaced : !!again || !!view.track
  const off = isNow && isOff && <ActivityPlaceButton />
  if (!isKnown && off) return off
  if (!isKnown)
    return (
      <div className="absolute inset-x-0 top-0 bottom-(--shown) grid place-items-center text-40 text-label-3">
        <UiIcon name="gps" {...(isNow && { look: 'seeks' })} />
      </div>
    )
  return (
    <>
      <ActivityMapLazy view={view} />
      <ActivityMapCredit>
        {way && !off && <ActivityLineChooser shows={line} theme={theme} scale={scale} canChoose={!picture.touch} />}
      </ActivityMapCredit>
      {off}
    </>
  )
}
