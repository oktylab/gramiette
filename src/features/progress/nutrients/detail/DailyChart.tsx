'use client'
import type { ReactElement } from 'react'
import { nutrients } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import { Amounts } from '@/features/progress/Amounts'
import { useRange } from '@/features/progress/range/useRange'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { toAmount } from './toAmount'

interface DailyChartProps {
  code: DriCode
  reference?: number
  /** the reference is the most, not the least */
  isLimit?: boolean
}

export function DailyChart({ code, reference, isLimit }: DailyChartProps): ReactElement {
  const { t } = useApp()
  const { finished, facts } = useRange()
  const { days, unit } = useData(nutrients.history, { query: { code, ...finished, date: facts.today } })
  return (
    <div className="mt-5">
      <Amounts label={t(`nutrient.${code}`)} days={days.map(toAmount)} unit={unit} goal={reference} isLimit={isLimit} />
    </div>
  )
}
