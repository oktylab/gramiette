import type { ReactElement } from 'react'
import { titleOf } from '@/frontend/utils/activity/activityText'
import { UiIcon, UiIconButton } from '@/frontend/components/ui'
import type { Activity } from '@/shared/schemas/activity/activities'
import { ActivityCardHead } from '@/frontend/features/activity/components/card/ActivityCardHead'
import { useApp } from '@/frontend/hooks/app/useApp'
import { relDay } from '@/frontend/services/clock/clockDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySavedHeadProps {
  item: Activity
  onReplay: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySavedHead({ item, onReplay }: ActivitySavedHeadProps): ReactElement {
  const { t, fmt } = useApp()
  const { date, startedAt } = item
  return (
    <ActivityCardHead
      title={titleOf(item, t)}
      about={`${relDay(date, t, fmt.date)}, ${fmt.time(startedAt)}`}
      aside={
        <UiIconButton look="round" label={t('activity.replay')} onClick={onReplay}>
          <UiIcon name="play" isFilled />
        </UiIconButton>
      }
    />
  )
}
