import type { ReactElement } from 'react'
import type { Open } from '@/features/today/opened'
import { useApp } from '@/page/app/useApp'
import { DayActivities } from './DayActivities'
import { DayWeight } from './DayWeight'
import { Drinks } from '@/features/today/water/Drinks'

interface DayFactsProps {
  date: string
  onOpen: Open
}

// What a day has beside its food.
export function DayFacts({ date, onOpen }: DayFactsProps): ReactElement {
  const { t } = useApp()
  return (
    <section className="today-facts">
      <h2>{t('today.also')}</h2>
      <Drinks date={date} onOpen={onOpen} />
      <DayWeight date={date} onOpen={onOpen} />
      <DayActivities date={date} />
    </section>
  )
}
