import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import type { ReactElement } from 'react'
import { useActivityRemove } from '@/frontend/hooks/activity/useActivityRemove'
import type { Activity } from '@/shared/schemas/activity/activities'
import { ActivityWayFacts } from '@/frontend/features/activity/components/card/ActivityWayFacts'
import { ActivityWayGraph } from '@/frontend/features/activity/components/graph/ActivityWayGraph'
import { goBack } from '@/frontend/services/navigation/navigationGoBack'
import { ActivitySavedChanges } from './ActivitySavedChanges'
import { ActivitySavedHead } from './ActivitySavedHead'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySavedCardProps {
  item: Activity
  way: ActivitySavedWay
  at: number | null
  onAt: (at: number | null) => void
  onReplay: () => void
  onEdit: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySavedCard({ item, way, at, onAt, onReplay, onEdit }: ActivitySavedCardProps): ReactElement {
  const remove = useActivityRemove()

  return (
    <>
      <ActivitySavedHead item={item} onReplay={onReplay} />
      <ActivityWayFacts gone={{ ...item, metres: item.distanceM }} />
      <ActivityWayGraph {...{ item, way, at, onAt }} />
      <ActivitySavedChanges
        item={item}
        onEdit={onEdit}
        onRemove={() => remove(item.id, { onSuccess: () => goBack('/activity') })}
      />
    </>
  )
}
