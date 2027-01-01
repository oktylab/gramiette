import { type ReactElement, useSyncExternalStore } from 'react'
import { UiChoice, UiIcon, UiIconButton } from '@/frontend/components/ui'
import { ACTIVITY_PLAY } from '@/frontend/features/activity/config/activitySensors'
import type { ActivityPlayer } from '@/frontend/features/activity/services/ActivityPlayer'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySensorsPlayBarProps {
  player: ActivityPlayer
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySensorsPlayBar({ player }: ActivitySensorsPlayBarProps): ReactElement {
  const { t } = useApp()
  const { speed, isGoing } = useSyncExternalStore(player.subscribe, player.now, player.now)
  return (
    <div className="flex items-center justify-between gap-12 pt-8">
      <UiIconButton
        look="main"
        label={t(isGoing ? 'activity.pause' : 'activity.play')}
        onClick={isGoing ? player.pause : player.play}
      >
        <UiIcon name={isGoing ? 'pause' : 'play'} isFilled />
      </UiIconButton>
      <UiChoice
        label={t('activity.play.speed')}
        options={uiChoices(
          ACTIVITY_PLAY.speeds.map((value) => ({ value, label: `${value}×` })),
          speed,
          player.goAt,
        )}
      />
    </div>
  )
}
