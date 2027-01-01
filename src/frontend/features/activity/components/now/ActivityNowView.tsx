import { useSuspenseQueries } from '@tanstack/react-query'
import { type ReactElement, useDeferredValue, useEffect } from 'react'
import { addDays } from '@/shared/utils/days'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { ActivityLiveLazy } from './ActivityLiveLazy'
import { ActivityReadyPanel } from './ActivityReadyPanel'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { bodyQueries } from '@/frontend/queries/bodyQueries'
import { activitySteps } from '@/frontend/features/activity/services/ActivitySteps'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'
import { bodyWeightsAsked } from '@/frontend/utils/body/bodyWeightsAsked'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityNowViewProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityNowView(_props: ActivityNowViewProps): ReactElement {
  const today = clockCalendar.localISO()
  const [going, past] = useSuspenseQueries({
    queries: [
      activityQueries.going(),
      activityQueries.list({ from: addDays(today, -729), to: addDays(today, 1) }),
      bodyQueries.readings(bodyWeightsAsked(today)),
    ],
  })
  useEffect(() => recorderWhereabouts.watch(), [])
  useEffect(() => activitySteps.watch(), [])
  const { item } = going.data
  const loaded = useDeferredValue(item?.id)
  if (!item || item.id !== loaded) return <ActivityReadyPanel list={past.data.items} />
  return <ActivityLiveLazy key={item.id} item={item} />
}
