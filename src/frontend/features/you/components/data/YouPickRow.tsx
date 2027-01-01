import type { ReactElement } from 'react'
import { ActivityRowContent } from '@/frontend/components/activity/ActivityRowContent'
import { ActivityRowFrame } from '@/frontend/components/activity/ActivityRowFrame'
import type { YouPickable } from '@/frontend/features/you/schemas/youPickable'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { relDay } from '@/frontend/services/clock/clockDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouPickRowProps {
  item: YouPickable
  isPicked: boolean
  onPick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouPickRow({ item: { looks, more, isOff }, isPicked, onPick }: YouPickRowProps): ReactElement {
  const { t, fmt } = useApp()
  const about = `${relDay(clockCalendar.localISO(new Date(looks.startedAt)), t, fmt.date)}, ${more}`
  return (
    <ActivityRowFrame isPicked={isPicked} isOff={!!isOff} onClick={onPick}>
      <ActivityRowContent item={looks} about={about} />
    </ActivityRowFrame>
  )
}
