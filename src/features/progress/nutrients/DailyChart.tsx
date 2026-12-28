'use client'
import { type ReactElement, useState } from 'react'
import { ErrorBox, Skeleton } from '@/components/ui'
import { type NutrientHistory, nutrients } from '@/contracts/nutrients'
import { addDays, daysBetween } from '@/domain/days'
import { clamp } from '@/domain/numbers'
import type { DriCode } from '@/domain/nutrients'
import type { AmountDay } from '@/features/progress/amountColumns'
import { Amounts } from '@/features/progress/Amounts'
import { Periods } from '@/features/progress/Periods'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { OwnDates } from './OwnDates'

const PERIODS = ['30', '90', '365', 'own'] as const
// As far as one question to the engine goes.
const MOST_DAYS = 730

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
  const today = localISO()
  const yesterday = addDays(today, -1)
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('30')
  const [own, setOwn] = useState({ from: addDays(yesterday, -29), to: yesterday })
  const to = period === 'own' ? own.to : yesterday
  const days = period === 'own' ? clamp(daysBetween(own.from, own.to) + 1, 1, MOST_DAYS) : Number(period)
  const { data, error, reload } = useAnswer(nutrients.history, {
    query: { code, from: addDays(to, 1 - days), to, date: today },
  })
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
        <Periods value={period} onChange={setPeriod} options={PERIODS} />
      </div>
      {period === 'own' && <OwnDates {...own} latest={yesterday} onChange={setOwn} />}
    </div>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function toAmount({ date, food, supplements, partial }: NutrientHistory['days'][number]): AmountDay {
  const isKnown = food !== null || supplements > 0
  return { date, value: isKnown ? (food ?? 0) + supplements : null, isLeast: partial }
}
