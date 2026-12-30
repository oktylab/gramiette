'use client'
import type { ReactElement } from 'react'
import { arrivalDay } from '@/components/energy/arrivalDay'
import { Stat } from '@/components/ui'
import type { Reading } from '@/contracts/readings'
import { tenths } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { arrivalOf, changeFact, type WeightFacts, within } from './changeFact'
import type { WeightChart } from './weightChart'

interface WeightFigureProps {
  chart: WeightChart
  held: { kg: number | null; margin: number }
  facts: WeightFacts
  last: Reading
}

export function WeightFigure({ chart, held, facts, last }: WeightFigureProps): ReactElement {
  const { t, fmt, user } = useApp()
  const kg = (chart.hasTrend ? chart.line.at(-1) : null) ?? last.value
  const days = held.kg ? within(chart.line, held.kg, held.margin) : null
  const moved = days?.of || facts.items.length < 2 ? null : changeFact(chart, fmt, user.locale)
  const arrival = arrivalOf(facts)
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
