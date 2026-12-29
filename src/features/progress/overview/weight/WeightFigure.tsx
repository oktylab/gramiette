'use client'
import type { ReactElement } from 'react'
import { arrivalDay } from '@/components/goal/arrivalDay'
import { Stat } from '@/components/ui'
import type { Reading } from '@/contracts/readings'
import { tenths } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { arrivalOf } from './arrivalOf'
import { within } from './change'
import type { WeightChart, WeightFacts } from './weightChart'
import { changeFact } from './weightWords'

interface WeightFigureProps {
  chart: WeightChart
  held: { kg: number | null; margin: number }
  facts: WeightFacts
  last: Reading
}

// The weight, how it moved, and the day of the goal, the two on the same lines as the numbers of the other cards.
export function WeightFigure({ chart, held, facts, last }: WeightFigureProps): ReactElement {
  const { t, fmt, user } = useApp()
  const kg = (chart.hasTrend ? chart.line.at(-1) : null) ?? last.value
  const days = held.kg ? within(chart.line, held.kg, held.margin) : null
  const moved = days?.of || facts.items.length < 2 ? null : changeFact(chart, fmt, user.locale)
  const arrival = arrivalOf(facts)
  // the way somebody eats now says when, and the plan until that is known
  const goalKey = facts.energy?.forecast.asNow ? 'progress.goal.now' : 'progress.goal'
  return (
    <>
      <div className="big">
        {fmt.num(tenths(fmt.weightValue(kg)), 1)}
        <small>{fmt.weightUnit}</small>
      </div>
      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-4 empty:hidden">
        {!!days?.of && (
          <Stat
            minor
            label={t('progress.weight.inside')}
            value={t('progress.count', { n: days.inside, of: days.of })}
          />
        )}
        {moved && <Stat minor label={t('progress.weight.over', { time: moved.time })} value={moved.by} />}
        {arrival && <Stat minor label={t(goalKey)} value={arrivalDay(arrival, facts.today, fmt)} />}
      </div>
    </>
  )
}
