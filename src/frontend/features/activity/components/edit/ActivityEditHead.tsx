import type { ReactElement } from 'react'
import { UiButton } from '@/frontend/components/ui'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import type { Activity } from '@/shared/schemas/activity/activities'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activityClockText } from '@/frontend/features/activity/utils/view/activityClockText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityEditHeadProps {
  item: Activity
  onDone: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityEditHead({ item: { distanceM, seconds }, onDone }: ActivityEditHeadProps): ReactElement {
  const { t } = useApp()
  const { value, unit } = useActivityWayText().far(distanceM)
  return (
    <div className="pointer-events-none absolute top-[calc(var(--spacing-safe-t)+12px)] right-(--beside) left-[calc(20px+var(--spacing-safe-l))] z-1 flex items-center justify-between gap-12">
      <p
        className="flex flex-wrap gap-x-14 text-20 font-650 tracking-15 whitespace-nowrap tabular-nums text-shadow-halo"
        role="status"
      >
        <span>{`${value} ${unit}`}</span>
        <span>{activityClockText(seconds)}</span>
      </p>
      <UiButton look="strong" size="small" onClick={onDone}>
        {t('common.done')}
      </UiButton>
    </div>
  )
}
