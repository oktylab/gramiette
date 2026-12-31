import { useSuspenseQueries } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { addDays } from '@/shared/utils/days'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { ActivityLiveView } from './ActivityLiveView'
import { ActivityReadyPanel } from './ActivityReadyPanel'
import { activityQueries } from '@/frontend/queries/activityQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityNowViewProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityNowView(_props: ActivityNowViewProps): ReactElement {
  const today = clockCalendar.localISO()
  const [going, past] = useSuspenseQueries({
    queries: [activityQueries.going(), activityQueries.list({ from: addDays(today, -729), to: addDays(today, 1) })],
  })
  const { item } = going.data
  return item ? <ActivityLiveView key={item.id} item={item} /> : <ActivityReadyPanel list={past.data.items} />
}
