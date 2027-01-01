import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import { ACTIVITY_MOTIONS, type ActivityShown } from '@/frontend/config/activity'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityMotionMarkProps {
  motion: ActivityShown
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityMotionMark({ motion }: ActivityMotionMarkProps): ReactElement {
  const { icon, isCounted } = ACTIVITY_MOTIONS[motion]
  const isLooking = motion === 'finding' || motion === 'unsure'
  return (
    <span
      className={uiLooks(
        'relative grid size-(--sees,40px) flex-none place-items-center rounded-circle text-22 transition-[background,color] duration-med',
        isCounted ? 'bg-label text-layer' : 'bg-soft text-label',
        isLooking && 'after:absolute after:inset-0 after:animate-ring after:rounded-circle after:border-2',
      )}
    >
      <UiIcon name={icon} isFilled={isCounted} />
    </span>
  )
}
