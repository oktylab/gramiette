import type { ReactElement } from 'react'
import { ActivityGoingCard } from '@/frontend/features/activity/components/card/ActivityGoingCard'
import { ActivityGoingFoot } from '@/frontend/features/activity/components/card/ActivityGoingFoot'
import { ActivityPanelLayout } from '@/frontend/features/activity/components/card/ActivityPanelLayout'
import { ActivityRoutePicture } from '@/frontend/features/activity/components/map/ActivityRoutePicture'
import { useActivityGoing } from '@/frontend/features/activity/hooks/live/useActivityGoing'
import { useActivitySensors } from '@/frontend/features/activity/hooks/sensors/useActivitySensors'
import { UiIconButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { GoingActivity } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityLiveViewProps {
  item: GoingActivity
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityLiveView({ item }: ActivityLiveViewProps): ReactElement {
  const { t } = useApp()
  const { going, canFinish, isFinishing, finish, discard } = useActivityGoing(item)
  const sensors = useActivitySensors()
  const { isOpen, seen } = sensors
  const { way, raw, unsure } = seen?.then ?? going
  return (
    <ActivityPanelLayout
      size="going"
      picture={(covered) => (
        <ActivityRoutePicture
          {...{ covered, way, raw, unsure }}
          heard={seen?.heard ?? null}
          again={seen?.again ?? null}
          isLive
        />
      )}
      foot={!isOpen && <ActivityGoingFoot going={going} onEnd={canFinish ? finish : null} isBusy={isFinishing} />}
    >
      <ActivityGoingCard going={going} sensors={sensors}>
        <UiIconButton icon="trash" look="round" label={t('activity.discard')} isOff={isFinishing} onClick={discard} />
      </ActivityGoingCard>
    </ActivityPanelLayout>
  )
}
