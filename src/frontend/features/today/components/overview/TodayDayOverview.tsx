import { useSuspenseQueries } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiAnswer } from '@/frontend/components/ui'
import { NutrientDayPlate } from '@/frontend/components/nutrients/NutrientDayPlate'
import { TODAY_PLATE_LOOK } from '@/frontend/features/today/config/today'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDayOverviewProps {
  date: string
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDayOverview({ date, onOpen }: TodayDayOverviewProps): ReactElement {
  const { t } = useApp()
  const [day, plan] = useSuspenseQueries({ queries: [diaryQueries.day(date), energyQueries.targets(date)] })
  const { current, delta } = plan.data
  return (
    <UiAnswer>
      <button type="button" className={TODAY_PLATE_LOOK} onClick={() => onOpen({ is: 'details' })}>
        <span className="sr-only">{t('today.details')}</span>
        <NutrientDayPlate eaten={day.data.totals} targets={current} isOver={date < clockCalendar.localISO()}>
          {delta !== 0 && current?.energy !== undefined && (
            <span className="text-14 text-label-2">{t(delta > 0 ? 'today.status.high' : 'today.status.low')}</span>
          )}
        </NutrientDayPlate>
      </button>
    </UiAnswer>
  )
}
