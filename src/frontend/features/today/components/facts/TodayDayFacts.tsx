import type { ReactElement } from 'react'
import type { TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { useApp } from '@/frontend/hooks/app/useApp'
import { TodayDayActivities } from './TodayDayActivities'
import { TodayDayWeightRow } from './TodayDayWeightRow'
import { TodayDrinks } from './TodayDrinks'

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
    <section className="mt-40">
      <h2 className="mb-8 text-20 font-700 tracking-22">{t('today.also')}</h2>
      <TodayDrinks date={date} onOpen={onOpen} />
      <TodayDayWeightRow date={date} onOpen={onOpen} />
      <TodayDayActivities date={date} />
    </section>
  )
}
