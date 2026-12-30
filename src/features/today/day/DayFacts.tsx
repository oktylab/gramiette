import type { ReactElement, ReactNode } from 'react'
import type { Open } from '@/features/today/opened'
import { useApp } from '@/page/app/useApp'
import { DayActivities } from './DayActivities'
import { DayWeight } from './DayWeight'

interface DayFactsProps {
  date: string
  onOpen: Open
  /** what was drunk */
  children: ReactNode
}

// What a day has beside its food.
export function DayFacts({ date, onOpen, children }: DayFactsProps): ReactElement {
  const { t } = useApp()
  return (
    <section className="today-facts">
      <h2>{t('today.also')}</h2>
      {children}
      <DayWeight date={date} onOpen={onOpen} />
      <DayActivities date={date} />
    </section>
  )
}
