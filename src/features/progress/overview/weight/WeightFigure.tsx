'use client'
import type { ReactElement } from 'react'
import type { Weight } from '@/contracts/bodyWeights'
import { tenths } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { within } from './change'
import type { WeightChart } from './weightChart'
import { changeSentence } from './weightWords'

interface WeightFigureProps {
  chart: WeightChart
  held: { kg: number | null; margin: number }
  last: Weight
  today: string
  leadsWithTrend: boolean
}

export function WeightFigure({ chart, held, last, today, leadsWithTrend }: WeightFigureProps): ReactElement {
  const { t, fmt, user } = useApp()
  const isTrend = chart.hasTrend && leadsWithTrend
  const kg = (isTrend ? chart.line.at(-1) : null) ?? last.weightKg
  const days = held.kg ? within(chart.line, held.kg, held.margin) : null
  const scaleKey = last.date === today ? 'progress.scale.today' : 'progress.scale.last'
  return (
    <>
      <div className="big">
        {fmt.num(tenths(fmt.weightValue(kg)), 1)}
        <small>{fmt.weightUnit}</small>
      </div>
      <p className="muted mt-2">
        {days?.of
          ? t('progress.weight.inside', { n: days.inside, of: days.of })
          : changeSentence(chart, t, fmt, user.locale)}
      </p>
      {isTrend && <p className="small muted">{t(scaleKey, { v: fmt.weight(last.weightKg) })}</p>}
    </>
  )
}
