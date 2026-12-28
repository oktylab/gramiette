'use client'
import type { ReactElement } from 'react'
import { BarChart } from '@/components/charts'
import { useApp } from '@/page/app/useApp'
import { amountColumns, type AmountDay } from './amountColumns'
import { nutrientAmount } from './nutrientAmount'

interface AmountsProps {
  label: string
  days: AmountDay[]
  unit: string
  goal?: number
  /** the goal is the most a day should have */
  isLimit?: boolean
  height?: number
}

// Columns of one amount: days, and weeks or months once there are many.
export function Amounts({ label, days, unit, goal, isLimit, height = 150 }: AmountsProps): ReactElement {
  const { t, fmt } = useApp()
  const columns = amountColumns(days, unit, t, fmt)
  if (columns.every((column) => column.value === null)) return <p className="muted">{t('progress.notYet')}</p>
  return (
    <BarChart
      label={label}
      dates={columns.map((column) => column.first)}
      columns={columns}
      goal={goal ? { value: goal, name: t(isLimit ? 'progress.limit' : 'progress.target') } : null}
      format={(value) => nutrientAmount(value, unit, fmt)}
      axis={(value) => fmt.num(value, value < 10 ? 1 : 0)}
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
