import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { ActivityRow } from '@/frontend/components/activity/ActivityRow'
import { UiIconButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import { durationText } from '@/frontend/utils/activity/activityText'
import { daysFrom } from '@/frontend/features/today/utils/todayShownDay'
import { TodayFactRow } from './TodayFactRow'
import { ActivityRows } from '@/frontend/components/activity/ActivityRows'
import { activityQueries } from '@/frontend/queries/activityQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDayActivitiesProps {
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDayActivities({ date }: TodayDayActivitiesProps): ReactElement | null {
  const { t, fmt } = useApp()
  const done = useSuspenseQuery(activityQueries.list(daysFrom(date))).data.items
  if (done.length)
    return (
      <ActivityRows look="day">
        {done.toReversed().map((item) => (
          <ActivityRow
            key={item.id}
            look="day"
            item={item}
            about={`${fmt.time(item.startedAt)}, ${durationText(item.seconds, t)}`}
            onOpen={() => openPage(`/activity?id=${item.id}`)}
          />
        ))}
      </ActivityRows>
    )
  if (date !== clockCalendar.localISO()) return null
  const start = <UiIconButton icon="plus" label={t('activity.start')} onClick={() => openPage('/activity')} />
  return <TodayFactRow picture="sneaker" title={t('tab.activity')} action={start} />
}
