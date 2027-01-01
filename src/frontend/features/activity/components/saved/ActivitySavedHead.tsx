import type { ReactElement } from 'react'
import { titleOf } from '@/frontend/utils/activity/activityText'
import { ActivitySensorsButton } from '@/frontend/features/activity/components/sensors/ActivitySensorsButton'
import type { ActivitySensorsShown } from '@/frontend/features/activity/schemas/activitySensors'
import type { Activity } from '@/shared/schemas/activity/activities'
import { ActivityCardHead } from '@/frontend/features/activity/components/card/ActivityCardHead'
import { useApp } from '@/frontend/hooks/app/useApp'
import { relDay } from '@/frontend/services/clock/clockDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySavedHeadProps {
  item: Activity
  sensors: ActivitySensorsShown | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySavedHead({ item, sensors }: ActivitySavedHeadProps): ReactElement {
  const { t, fmt } = useApp()
  const { date, startedAt } = item
  return (
    <ActivityCardHead
      title={titleOf(item, t)}
      about={`${relDay(date, t, fmt.date)}, ${sensors?.seen?.time ?? fmt.time(startedAt)}`}
      aside={sensors && <ActivitySensorsButton sensors={sensors} />}
    />
  )
}
