import type { ReactElement } from 'react'
import { energyArrivalDay } from '@/frontend/utils/energy/energyArrivalDay'
import { UiStat, UiFigure } from '@/frontend/components/ui'
import type { Reading } from '@/shared/schemas/body/readings'
import { tenths } from '@/shared/utils/numbers'
import { useApp } from '@/frontend/hooks/app/useApp'
import {
  arrivalOf,
  changeFact,
  type ProgressWeightFacts,
  within,
} from '@/frontend/features/progress/utils/body/progressChangeFact'
import type {
  ProgressHeldWeight,
  ProgressWeightLine,
} from '@/frontend/features/progress/utils/charts/progressWeightChart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressWeightFigureProps {
  chart: ProgressWeightLine
  held: ProgressHeldWeight
  facts: ProgressWeightFacts
  last: Reading
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressWeightFigure({ chart, held, facts, last }: ProgressWeightFigureProps): ReactElement {
  const { t, fmt, user } = useApp()
  const kg = (chart.hasTrend ? chart.line.at(-1) : null) ?? last.value
  const days = held.kg ? within(chart.line, held.kg, held.margin) : null
  const moved = days?.of || facts.items.length < 2 ? null : changeFact(chart, fmt, user.locale)
  const arrival = arrivalOf(facts)
  const goalKey = facts.energy?.forecast.asNow ? 'progress.goal.now' : 'progress.goal'
  return (
    <>
      <UiFigure look="big" unit={fmt.weightUnit}>
        {fmt.num(tenths(fmt.weightValue(kg)), 1)}
      </UiFigure>
      <div className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-16 empty:hidden">
        {!!days?.of && (
          <UiStat
            isMinor
            label={t('progress.weight.inside')}
            value={t('progress.count', { n: days.inside, of: days.of })}
          />
        )}
        {moved && <UiStat isMinor label={t('progress.weight.over', { time: moved.time })} value={moved.by} />}
        {arrival && <UiStat isMinor label={t(goalKey)} value={energyArrivalDay(arrival, facts.today, fmt)} />}
      </div>
    </>
  )
}
