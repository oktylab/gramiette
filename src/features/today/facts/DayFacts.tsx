import type { ReactElement } from 'react'
import type { Open } from '@/features/today/day/opened'
import { useApp } from '@/page/app/useApp'
import { DayActivities } from './DayActivities'
import { DayWeight } from './DayWeight'
import { Drinks } from './Drinks'

interface DayFactsProps {
  date: string
  onOpen: Open
}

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
