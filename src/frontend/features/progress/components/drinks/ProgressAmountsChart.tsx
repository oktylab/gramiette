import type { ReactElement } from 'react'
import { ChartBars } from '@/frontend/components/charts/ChartBars'
import { useApp } from '@/frontend/hooks/app/useApp'
import {
  amountColumns,
  type ProgressAmountDay,
  nutrientAmount,
} from '@/frontend/features/progress/utils/charts/progressAmountColumns'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressAmountsChartProps {
  label: string
  days: ProgressAmountDay[]
  unit: string
  goal?: number | undefined
  isLimit?: boolean | undefined
  height?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressAmountsChart({
  label,
  days,
  unit,
  goal,
  isLimit,
  height = 150,
}: ProgressAmountsChartProps): ReactElement {
  const { t, fmt } = useApp()
  const columns = amountColumns(days, unit, t, fmt)
  return (
    <ChartBars
      label={label}
      dates={columns.map((column) => column.first)}
      columns={columns}
      goal={goal ? { value: goal, name: t(isLimit ? 'progress.limit' : 'progress.target') } : null}
      format={(value) => nutrientAmount(value, unit, fmt)}
      axis={fmt.amount}
      readout={(i) => {
        const column = columns[i]
        return column?.text ? { when: column.name, rows: [{ value: column.text }] } : null
      }}
      table={{
        columns: [t('common.date'), label],
        rows: columns.flatMap(({ name, text }) => (text ? [[name, text]] : [])),
      }}
      height={height}
    />
  )
}
