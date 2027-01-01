import type { ReactElement } from 'react'
import Skeleton from 'react-loading-skeleton'
import { UiPanel } from '@/frontend/components/ui'
import { TODAY_MEAL_LOOKS } from '@/frontend/features/today/config/today'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayMealsWaitingProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayMealsWaiting(_props: TodayMealsWaitingProps): ReactElement {
  const { user } = useApp()
  return (
    <UiPanel>
      {user.settings.mealSlots.map(({ id }) => (
        <div key={id} className={TODAY_MEAL_LOOKS.whole}>
          <div className={TODAY_MEAL_LOOKS.head}>
            <Skeleton width="6em" containerClassName="text-18" />
          </div>
        </div>
      ))}
    </UiPanel>
  )
}
