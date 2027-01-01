import type { ReactElement } from 'react'
import { UiIconButton } from '@/frontend/components/ui'
import { useActivityAsks } from '@/frontend/features/activity/hooks/map/useActivityAsks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activitySteps } from '@/frontend/features/activity/services/ActivitySteps'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityAskCoverProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityAskCover(_props: ActivityAskCoverProps): ReactElement {
  const { t } = useApp()
  const { isPlaceOn, steps } = useActivityAsks()
  const place = { name: t('activity.asks.place'), icon: 'gps', isOn: isPlaceOn, ask: recorderWhereabouts.wake }
  const walked = { name: t('activity.asks.steps'), icon: 'foot', isOn: steps === 'yes', ask: activitySteps.wake }
  const asks = steps === 'absent' ? [place] : [place, walked]
  return (
    <div className="absolute inset-0 z-1 flex items-center justify-center gap-32 bg-page/72 pt-safe-t pr-(--beside) pb-(--shown) pl-[calc(14px+var(--spacing-safe-l)+var(--spacing-rail))] backdrop-blur-[6px]">
      {asks.map(({ name, icon, isOn, ask }) => (
        <label key={icon} className="grid justify-items-center gap-12 text-16 font-600">
          <UiIconButton
            look="ask"
            icon={isOn ? 'check' : icon}
            label={name}
            isPressed={isOn}
            onClick={() => void ask()}
          />
          {name}
        </label>
      ))}
    </div>
  )
}
