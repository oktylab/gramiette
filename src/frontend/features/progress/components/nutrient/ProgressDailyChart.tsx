import { useSuspenseQuery } from '@tanstack/react-query'
import { type ReactElement, useDeferredValue } from 'react'
import type { DriCode } from '@/shared/enums/nutrients'
import { ProgressAmountsChart } from '@/frontend/features/progress/components/drinks/ProgressAmountsChart'
import { useProgressRange } from '@/frontend/features/progress/hooks/useProgressRange'
import { useApp } from '@/frontend/hooks/app/useApp'
import { toAmount } from '@/frontend/features/progress/utils/nutrients/progressNutrientWords'
import { nutrientQueries } from '@/frontend/queries/nutrientQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressDailyChartProps {
  code: DriCode
  reference?: number
  isLimit?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressDailyChart({ code, reference, isLimit }: ProgressDailyChartProps): ReactElement {
  const { t } = useApp()
  const { finished, facts } = useProgressRange()
  const from = useDeferredValue(finished.from)
  const to = useDeferredValue(finished.to)
  const { days, unit } = useSuspenseQuery(nutrientQueries.history(code, { from, to, date: facts.today })).data
  return (
    <div className="mt-20">
      <ProgressAmountsChart
        label={t(`nutrient.${code}`)}
        days={days.map(toAmount)}
        unit={unit}
        goal={reference}
        isLimit={isLimit}
      />
    </div>
  )
}
