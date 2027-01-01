import type { ReactElement } from 'react'
import { ActivityRoutePicture } from '@/frontend/features/activity/components/map/ActivityRoutePicture'
import type { ActivityEditing } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySeenThen } from '@/frontend/features/activity/schemas/activitySensors'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySavedPictureProps {
  covered: number
  way: ActivitySavedWay | null
  editing: ActivityEditing
  seen: ActivitySeenThen | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySavedPicture({ covered, way, editing, seen }: ActivitySavedPictureProps): ReactElement {
  if (seen?.then) {
    const { way: gone, raw, unsure } = seen.then
    return (
      <ActivityRoutePicture {...{ covered, raw, unsure }} way={gone} heard={seen.heard} again={seen.again} isLive />
    )
  }
  if (!way) return <ActivityRoutePicture covered={covered} way={null} />
  const { isOpen, shown } = editing
  return (
    <ActivityRoutePicture
      covered={covered}
      way={way}
      raw={way.raw}
      began={way.recordedAt}
      heard={seen?.heard ?? null}
      {...(isOpen && shown)}
    />
  )
}
