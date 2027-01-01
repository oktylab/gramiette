import { type ReactElement, useSyncExternalStore } from 'react'
import { ActivityAskCover } from './ActivityAskCover'
import { ActivityMapCredit } from './ActivityMapCredit'
import { ActivityMapLazy } from './ActivityMapLazy'
import { ActivityLineChooser } from './ActivityLineChooser'
import { UiIcon } from '@/frontend/components/ui'
import {
  type ActivityPictureSource,
  useActivityMapView,
} from '@/frontend/features/activity/hooks/map/useActivityMapView'
import { useActivityAsks } from '@/frontend/features/activity/hooks/map/useActivityAsks'
import { hasPlace } from '@/frontend/features/activity/services/activityPlaceState'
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
  const { isMissing } = useActivityAsks()
  const isKnown = isNow ? isPlaced : !!again || !!view.track
  const off = isNow && isMissing && <ActivityAskCover />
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
