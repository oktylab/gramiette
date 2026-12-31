import type { ReactElement } from 'react'
import { ActivityRowContent } from '@/frontend/components/activity/ActivityRowContent'
import { durationText } from '@/frontend/utils/activity/activityText'
import { useApp } from '@/frontend/hooks/app/useApp'
import { relDay } from '@/frontend/services/clock/clockDays'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { YouFoundItem } from '@/frontend/features/you/services/youFoundItem'
import { ActivityRowFrame } from '@/frontend/components/activity/ActivityRowFrame'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouFoundRowProps {
  item: YouFoundItem
  isPicked: boolean
  onPick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouFoundRow({ item: { is, looks }, isPicked, onPick }: YouFoundRowProps): ReactElement {
  const { t, fmt } = useApp()
  const more = is === 'new' ? durationText(looks.seconds, t) : t(`you.import.${is}`)
  const about = `${relDay(clockCalendar.localISO(new Date(looks.startedAt)), t, fmt.date)}, ${more}`
  return (
    <ActivityRowFrame isPicked={isPicked} isOff={is !== 'new'} onClick={onPick}>
      <ActivityRowContent item={looks} about={about} />
    </ActivityRowFrame>
  )
}
