import type { ReactElement } from 'react'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import type { Activity } from '@/shared/schemas/activity/activities'
import { activityClockText } from '@/frontend/features/activity/utils/view/activityClockText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityEditHeadProps {
  item: Activity
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityEditHead({ item: { distanceM, seconds } }: ActivityEditHeadProps): ReactElement {
  const { value, unit } = useActivityWayText().far(distanceM)
  return (
    <p
      className="pointer-events-none absolute top-[calc(var(--spacing-safe-t)+20px)] right-(--beside) left-[calc(20px+var(--spacing-safe-l))] z-1 flex flex-wrap gap-x-14 text-20 font-650 tracking-15 whitespace-nowrap tabular-nums text-shadow-halo"
      role="status"
    >
      <span>{`${value} ${unit}`}</span>
      <span>{activityClockText(seconds)}</span>
    </p>
  )
}
