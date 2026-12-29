'use client'
import type { ReactElement } from 'react'
import { arrivalDay } from '@/components/goal/arrivalDay'
import type { Reading } from '@/contracts/readings'
import { tenths } from '@/domain/numbers'
import { wayAhead } from '@/features/progress/wayAhead'
import { useApp } from '@/page/app/useApp'
import { within } from './change'
import type { WeightChart, WeightFacts } from './weightChart'
import { heldKg } from './weightDrawing'
import { changeSentence } from './weightWords'

interface WeightFigureProps {
  chart: WeightChart
  held: { kg: number | null; margin: number }
  facts: WeightFacts
  last: Reading
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The weight, how it moved, and the day of the goal.
export function WeightFigure({ chart, held, facts, last }: WeightFigureProps): ReactElement {
  const { t, fmt, user } = useApp()
  const kg = (chart.hasTrend ? chart.line.at(-1) : null) ?? last.value
  const days = held.kg ? within(chart.line, held.kg, held.margin) : null
  const inside = days?.of ? t('progress.weight.inside', { n: days.inside, of: days.of }) : null
  const moved = facts.items.length > 1 ? (inside ?? changeSentence(chart, t, fmt, user.locale)) : null
  const arrival = arrivalOf(facts)
  return (
    <>
      <div className="big">
        {fmt.num(tenths(fmt.weightValue(kg)), 1)}
        <small>{fmt.weightUnit}</small>
      </div>
      {(moved || arrival) && (
        <p className="muted mt-2 flex flex-wrap justify-between gap-x-4">
          {moved && <span>{moved}</span>}
          {arrival && <span>{t('progress.goal.on', { date: arrivalDay(arrival, facts.today, fmt) })}</span>}
        </p>
      )}
    </>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A weight that is held has been reached already.
function arrivalOf({ energy, goal }: WeightFacts): string | null {
  if (!energy || !goal?.targetKg || heldKg(goal)) return null
  return wayAhead(energy.forecast).date
}
