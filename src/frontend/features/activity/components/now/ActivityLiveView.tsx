import type { ReactElement } from 'react'
import { ActivityGoingCard } from '@/frontend/features/activity/components/card/ActivityGoingCard'
import { ActivityGoingFoot } from '@/frontend/features/activity/components/card/ActivityGoingFoot'
import { ActivityPanelLayout } from '@/frontend/features/activity/components/card/ActivityPanelLayout'
import { ActivityRoutePicture } from '@/frontend/features/activity/components/map/ActivityRoutePicture'
import { useActivityGoing } from '@/frontend/features/activity/hooks/live/useActivityGoing'
import { UiButton } from '@/frontend/components/ui'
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
  const { going, isFinishing, finish, discard } = useActivityGoing(item)
  const { way, unsure } = going
  const end = way ? { text: t('activity.finish'), onEnd: finish } : { text: t('activity.discard'), onEnd: discard }
  return (
    <ActivityPanelLayout
      size="going"
      picture={(covered) => <ActivityRoutePicture covered={covered} way={way} unsure={unsure} isLive />}
      foot={<ActivityGoingFoot going={going} end={end} isBusy={isFinishing} />}
    >
      <ActivityGoingCard going={going}>
        {way && (
          <UiButton
            as={<button type="button" className="-me-12" />}
            look="dangerBare"
            size="word"
            isOff={isFinishing}
            onClick={discard}
          >
            {t('activity.discard')}
          </UiButton>
        )}
      </ActivityGoingCard>
    </ActivityPanelLayout>
  )
}
