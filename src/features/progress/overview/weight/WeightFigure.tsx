'use client'
import type { ReactElement } from 'react'
import type { Reading } from '@/contracts/readings'
import { tenths } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { within } from './change'
import type { WeightChart } from './weightChart'
import { changeSentence } from './weightWords'

// kg. Closer to the trend than this, the scale has nothing else to say.
const SAME = 0.1

interface WeightFigureProps {
  chart: WeightChart
  held: { kg: number | null; margin: number }
  last: Reading
  today: string
  /** the only weigh-in there is */
  isFirst: boolean
}

export function WeightFigure({ chart, held, last, today, isFirst }: WeightFigureProps): ReactElement {
  const { t, fmt, user } = useApp()
  const kg = (chart.hasTrend ? chart.line.at(-1) : null) ?? last.value
  const days = held.kg ? within(chart.line, held.kg, held.margin) : null
  const isOff = chart.hasTrend && Math.abs(kg - last.value) >= SAME
  const scaleKey = last.date === today ? 'progress.scale.today' : 'progress.scale.last'
  const inside = days?.of ? t('progress.weight.inside', { n: days.inside, of: days.of }) : null
  const line = isFirst ? t('progress.weight.first') : (inside ?? changeSentence(chart, t, fmt, user.locale))
  return (
    <>
      <div className="big">
        {fmt.num(tenths(fmt.weightValue(kg)), 1)}
        <small>{fmt.weightUnit}</small>
      </div>
      {line && <p className="muted mt-2">{line}</p>}
      {isOff && <p className="small muted">{t(scaleKey, { v: fmt.weight(last.value) })}</p>}
    </>
  )
}
