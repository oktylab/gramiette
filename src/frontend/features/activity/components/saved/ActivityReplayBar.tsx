import type { ReactElement } from 'react'
import { UiIconButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { ACTIVITY_LINE_LOOK } from '@/frontend/features/activity/config/activityMap'
import { ActivityReplayScale } from './ActivityReplayScale'
import type { ActivityReplay } from '@/frontend/features/activity/hooks/saved/useActivityReplay'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityReplayBarProps {
  replay: ActivityReplay
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityReplayBar({ replay, onClose }: ActivityReplayBarProps): ReactElement {
  const { t } = useApp()
  const { playing, second, speed } = replay
  return (
    <div className={uiLooks(ACTIVITY_LINE_LOOK, 'right-(--beside) gap-8 tabular-nums')} data-rides="">
      <ActivityReplayScale way={replay} playing={playing} second={second} />
      <UiIconButton look="speed" label={`${t('activity.replay.speed')} ${speed}×`} onClick={playing.faster}>
        {speed}×
      </UiIconButton>
      <UiIconButton look="speed" icon="xmark" label={t('common.close')} onClick={onClose} />
    </div>
  )
}
