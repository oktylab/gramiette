'use client'
import type { ReactElement } from 'react'
import { inkOf, YearGrid } from '@/components/charts'
import type { RingDay } from '@/contracts/rings'
import type { RingMetric } from '@/domain/rings'
import { useApp } from '@/page/app/useApp'
import { hasData } from './metric/hasData'

interface CalendarYearProps {
  year: number
  /** undefined until the answer is there */
  days: RingDay[] | undefined
  metric: RingMetric
  onMonth: (first: string) => void
}

export function CalendarYear({ year, days, metric, onMonth }: CalendarYearProps): ReactElement {
  const { t } = useApp()
  const byDate = new Map(days?.map((day) => [day.date, day]))
  const logged = (count: number): string =>
    t(count === 1 ? 'progress.logged.one' : 'progress.logged.days', { n: count })
  return (
    <>
      <p className="mb-4">{days ? logged(days.filter(hasData).length) : ' '}</p>
      <YearGrid
        year={year}
        ink={(date) => {
          const day = byDate.get(date)
          return inkOf(day?.values[metric], day?.targets[metric], hasData(day))
        }}
        summary={logged}
        onMonth={onMonth}
      />
    </>
  )
}
