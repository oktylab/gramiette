'use client'
import type { ReactElement } from 'react'
import { BarChart } from '@/components/charts'
import { useApp } from '@/page/app/useApp'
import { amountColumns, type AmountDay, nutrientAmount } from './amountColumns'

interface AmountsProps {
  label: string
  days: AmountDay[]
  unit: string
  goal?: number
  isLimit?: boolean
  height?: number
}

export function Amounts({ label, days, unit, goal, isLimit, height = 150 }: AmountsProps): ReactElement {
  const { t, fmt } = useApp()
  const columns = amountColumns(days, unit, t, fmt)
  return (
    <BarChart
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
