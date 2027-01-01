import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { type ReactElement, useMemo } from 'react'
import { useActivityRemove } from '@/frontend/hooks/activity/useActivityRemove'
import { ActivitySensorsPanel } from '@/frontend/features/activity/components/sensors/ActivitySensorsPanel'
import type { ActivitySensorsShown } from '@/frontend/features/activity/schemas/activitySensors'
import { fixesOfLine } from '@/shared/calculations/activity/line/fixes'
import type { Activity } from '@/shared/schemas/activity/activities'
import { ActivityWayFacts } from '@/frontend/features/activity/components/card/ActivityWayFacts'
import { ActivityRouteBars } from '@/frontend/features/activity/components/graph/ActivityRouteBars'
import { goBack } from '@/frontend/services/navigation/navigationGoBack'
import { ActivitySavedChanges } from './ActivitySavedChanges'
import { ActivitySavedHead } from './ActivitySavedHead'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySavedCardProps {
  item: Activity
  way: ActivitySavedWay | null
  sensors: ActivitySensorsShown
  onEdit: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySavedCard({ item, way, sensors, onEdit }: ActivitySavedCardProps): ReactElement {
  const remove = useActivityRemove()
  const { fixes: recorded, track } = item
  const fixes = useMemo(() => recorded ?? fixesOfLine(track), [recorded, track])
  const head = <ActivitySavedHead item={item} sensors={way && sensors} />
  const end = fixes.t.at(-1) ?? 0
  if (way && sensors.isOpen) {
    const of = { id: item.id, began: way.recordedAt, end, fixes, way, headings: null, sensors: null }
    return (
      <>
        {head}
        <ActivitySensorsPanel of={of} onSeen={sensors.onSeen} />
      </>
    )
  }

  return (
    <>
      {head}
      <ActivityRouteBars way={way} t={fixes.t} end={end} />
      <ActivityWayFacts gone={{ ...item, metres: item.distanceM, secondsPerM: item.seconds / item.distanceM }} />
      <ActivitySavedChanges
        item={item}
        onEdit={way && onEdit}
        onRemove={() => remove(item.id, { onSuccess: () => goBack('/activity') })}
      />
    </>
  )
}
