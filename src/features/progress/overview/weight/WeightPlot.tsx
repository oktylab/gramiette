'use client'
import type { ReactElement } from 'react'
import { LineChart, type TableData } from '@/components/charts'
import { useApp } from '@/page/app/useApp'
import type { WeightChart } from './weightChart'
import { weightDrawing } from './weightDrawing'
import { weightReadout } from './weightWords'

// Beyond three months single weigh-ins are noise.
const MOST_DAYS_WITH_DOTS = 92
// kg. A calm week does not look like a storm.
const LEAST_HEIGHT = 1.5

interface WeightPlotProps {
  chart: WeightChart
  held: { kg: number | null; margin: number }
  goalKg: number | null
  showsDots: boolean
  table: TableData
}

export function WeightPlot({ chart, held, goalKg, showsDots, table }: WeightPlotProps): ReactElement {
  const { t, fmt } = useApp()
  const { dates, lines, bands, dots } = weightDrawing(chart, held, fmt.weightValue)
  const hasDots = showsDots && chart.hasTrend && chart.past.length <= MOST_DAYS_WITH_DOTS
  return (
    <LineChart
      label={t('progress.weight')}
      dates={dates}
      lines={lines}
      dots={hasDots ? dots : undefined}
      bands={bands}
      goal={goalKg ? { value: fmt.weightValue(goalKg), name: t('progress.goal') } : null}
      format={(value) => `${fmt.num(value, 1)} ${fmt.weightUnit}`}
      axis={(value) => fmt.num(value, 1)}
      least={fmt.weightValue(LEAST_HEIGHT)}
      readout={(i) => weightReadout(chart, i, t, fmt)}
      table={table}
    />
  )
}
