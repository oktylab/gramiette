'use client'
import type { ReactElement } from 'react'
import { inkOf, YearGrid } from '@/components/charts'
import { eachDate } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import type { MeasureOn } from './metric/measures'

interface CalendarYearProps {
  year: number
  /** undefined until the answer is there */
  measure: MeasureOn | undefined
  onMonth: (first: string) => void
}

export function CalendarYear({ year, measure, onMonth }: CalendarYearProps): ReactElement {
  const { t } = useApp()
  const logged = (count: number): string =>
    t(count === 1 ? 'progress.logged.one' : 'progress.logged.days', { n: count })
  return (
    <>
      <p className="mb-4">
        {measure
          ? logged(eachDate(`${year}-01-01`, `${year}-12-31`).filter((date) => measure(date).isKnown).length)
          : ' '}
      </p>
      <YearGrid
        year={year}
        ink={(date) => {
          const { value, goal, isKnown = false } = measure?.(date) ?? {}
          return inkOf(value, goal, isKnown)
        }}
        summary={logged}
        onMonth={onMonth}
      />
    </>
  )
}
