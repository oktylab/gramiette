import type { ReactElement } from 'react'
import type { TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { useApp } from '@/frontend/hooks/app/useApp'
import { TodayDayActivities } from './TodayDayActivities'
import { TodayDayWeightRow } from './TodayDayWeightRow'
import { TodayDrinks } from './TodayDrinks'
import { TodayFactsFrame } from './TodayFactsFrame'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDayFactsProps {
  date: string
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDayFacts({ date, onOpen }: TodayDayFactsProps): ReactElement {
  const { t } = useApp()
  return (
    <TodayFactsFrame title={t('today.also')}>
      <TodayDrinks date={date} onOpen={onOpen} />
      <TodayDayWeightRow date={date} onOpen={onOpen} />
      <TodayDayActivities date={date} />
    </TodayFactsFrame>
  )
}
