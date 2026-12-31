import type { ReactElement } from 'react'
import { ActivityReplayBar } from './ActivityReplayBar'
import { ActivityRoutePicture } from '@/frontend/features/activity/components/map/ActivityRoutePicture'
import type { ActivityReplay } from '@/frontend/features/activity/hooks/saved/useActivityReplay'
import type { ActivityEditing } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { placesOf } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySavedPictureProps {
  covered: number
  way: ActivitySavedWay
  editing: ActivityEditing
  replay: ActivityReplay | null
  at: number | null
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySavedPicture({
  covered,
  way,
  editing,
  replay,
  at,
  onClose,
}: ActivitySavedPictureProps): ReactElement {
  if (replay) {
    const { way: gone, unsure, again } = replay
    const bar = <ActivityReplayBar replay={replay} onClose={onClose} />
    return <ActivityRoutePicture {...{ covered, unsure, again }} way={gone} isLive onCard={bar} />
  }
  const { isOpen, shown } = editing
  const seen = isOpen ? shown : { at: at === null ? null : (placesOf(way.track)[at] ?? null) }
  return <ActivityRoutePicture covered={covered} way={way} began={way.recordedAt} {...seen} />
}
