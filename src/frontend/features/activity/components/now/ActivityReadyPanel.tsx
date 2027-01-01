import { type ReactElement, useState, useSyncExternalStore } from 'react'
import { ActivityPastList } from './ActivityPastList'
import { ActivityWeekHead } from './ActivityWeekHead'
import { ActivityFacts } from '@/frontend/features/activity/components/card/ActivityFacts'
import { ActivityPanelLayout } from '@/frontend/features/activity/components/card/ActivityPanelLayout'
import { ActivityRoutePicture } from '@/frontend/features/activity/components/map/ActivityRoutePicture'
import { useActivityMapOffer } from '@/frontend/features/activity/hooks/map/useActivityMapOffer'
import { useActivityStart } from '@/frontend/features/activity/hooks/live/useActivityStart'
import { isPlaceOff } from '@/frontend/features/activity/services/activityPlaceState'
import { weekFacts } from '@/frontend/features/activity/utils/view/activityFacts'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import { UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'
import type { ActivityLine } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityReadyPanelProps {
  list: ActivityLine[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityReadyPanel({ list }: ActivityReadyPanelProps): ReactElement {
  const { t, fmt } = useApp()
  const way = useActivityWayText()
  const { start, isStarting } = useActivityStart()
  const isOff = useSyncExternalStore(recorderWhereabouts.subscribe, isPlaceOff, isPlaceOff)
  const offer = useActivityMapOffer()
  const [isUp, setIsUp] = useState(false)
  const onUp = list.length ? setIsUp : undefined
  const monday = fmt.weekOf(clockCalendar.localISO())
  const week = list.filter(({ date }) => date >= monday)
  const about = `${fmt.num(week.length, 0)} ${t(week.length === 1 ? 'activity.count.one' : 'activity.count')}`
  return (
    <ActivityPanelLayout
      size="ready"
      isUp={isUp}
      onUp={onUp}
      picture={(covered) => <ActivityRoutePicture covered={covered} way={null} isLive />}
      foot={
        !isOff && (
          <UiButton look="primary" size="tall" isOff={isStarting} onClick={offer?.open ?? start}>
            {offer?.label ?? t('activity.start')}
          </UiButton>
        )
      }
    >
      <ActivityWeekHead about={about} isOpen={isUp} onOpen={onUp} />
      <ActivityFacts facts={weekFacts(week, { t, fmt, way })} />
      <ActivityPastList list={list} isOpen={isUp} />
    </ActivityPanelLayout>
  )
}
