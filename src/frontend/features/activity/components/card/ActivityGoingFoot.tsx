import type { ReactElement } from 'react'
import { UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { ActivityGoingWay } from '@/frontend/features/activity/utils/view/activityDrawnLive'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGoingFootProps {
  going: Pick<ActivityGoingWay, 'isPaused' | 'pause' | 'resume'>
  onEnd: (() => void) | null
  isBusy?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityGoingFoot({ going, onEnd, isBusy = false }: ActivityGoingFootProps): ReactElement {
  const { t } = useApp()
  const { isPaused, pause, resume } = going
  const main = (
    <UiButton look="primary" size="tall" isOff={isBusy} onClick={isPaused ? resume : pause}>
      {t(isPaused ? 'activity.resume' : 'activity.pause')}
    </UiButton>
  )
  const leave = isPaused && onEnd && (
    <UiButton size="tall" isOff={isBusy} onClick={onEnd}>
      {t('activity.finish')}
    </UiButton>
  )
  if (!leave) return main
  return (
    <div className="grid grid-cols-[2fr_3fr] gap-10" data-page-foot="">
      {leave}
      {main}
    </div>
  )
}
