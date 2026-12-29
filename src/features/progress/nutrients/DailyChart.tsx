'use client'
import type { ReactElement } from 'react'
import { ErrorBox, Skeleton } from '@/components/ui'
import { type NutrientHistory, nutrients } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import type { AmountDay } from '@/features/progress/amountColumns'
import { Amounts } from '@/features/progress/Amounts'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { useRange } from '@/features/progress/range/useRange'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'

interface DailyChartProps {
  code: DriCode
  reference?: number
  /** the reference is the most, not the least */
  isLimit?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function DailyChart({ code, reference, isLimit }: DailyChartProps): ReactElement {
  const { t } = useApp()
  const range = useRange()
  const { data, error, reload } = useAnswer(
    nutrients.history,
    range && { query: { code, ...range.finished, date: range.facts.today } },
  )
  return (
    <div className="mt-5">
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!data} />}
      {data && (
        <Amounts
          label={t(`nutrient.${code}`)}
          days={data.days.map(toAmount)}
          unit={data.unit}
          goal={reference}
          isLimit={isLimit}
        />
      )}
      {!data && !error && <Skeleton height={160} />}
      <div className="mt-3">
        <RangePicker range={range} />
      </div>
    </div>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function toAmount({ date, amount, partial }: NutrientHistory['days'][number]): AmountDay {
  return { date, value: amount, isLeast: partial }
}
