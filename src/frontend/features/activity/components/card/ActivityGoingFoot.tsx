import type { ReactElement } from 'react'
import { UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { ActivityGoingWay } from '@/frontend/features/activity/utils/view/activityDrawnLive'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGoingFootProps {
  going: Pick<ActivityGoingWay, 'isPaused' | 'pause' | 'resume'>
  end?: { text: string; onEnd: () => void }
  isBusy?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityGoingFoot({ going, end, isBusy = false }: ActivityGoingFootProps): ReactElement {
  const { t } = useApp()
  const { isPaused, pause, resume } = going
  const main = (
    <UiButton look="primary" size="tall" isOff={isBusy} onClick={isPaused ? resume : pause}>
      {t(isPaused ? 'activity.resume' : 'activity.pause')}
    </UiButton>
  )
  if (!isPaused || !end) return main
  return (
    <div className="grid grid-cols-[2fr_3fr] gap-10" data-page-foot="">
      <UiButton size="tall" isOff={isBusy} onClick={end.onEnd}>
        {end.text}
      </UiButton>
      {main}
    </div>
  )
}
