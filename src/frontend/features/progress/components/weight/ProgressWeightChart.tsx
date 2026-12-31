import type { ReactElement } from 'react'
import { ChartLines } from '@/frontend/components/charts/ChartLines'
import { useApp } from '@/frontend/hooks/app/useApp'
import {
  type ProgressHeldWeight,
  type ProgressWeightLine,
  weightDrawing,
  weightReadout,
  weightTable,
} from '@/frontend/features/progress/utils/charts/progressWeightChart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressWeightChartProps {
  chart: ProgressWeightLine
  held: ProgressHeldWeight
  goalKg: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressWeightChart({ chart, held, goalKg }: ProgressWeightChartProps): ReactElement {
  const { t, fmt } = useApp()
  const { dates, lines, bands, dots } = weightDrawing(chart, held, fmt.weightValue)
  const hasDots = chart.hasTrend && chart.past.length <= 92
  return (
    <ChartLines
      label={t('progress.weight')}
      dates={dates}
      lines={lines}
      dots={hasDots ? dots : undefined}
      bands={bands}
      goal={goalKg ? { value: fmt.weightValue(goalKg), name: t('progress.goal') } : null}
      format={(value) => `${fmt.num(value, 1)} ${fmt.weightUnit}`}
      axis={(value) => fmt.num(value, 1)}
      least={fmt.weightValue(1.5)}
      readout={(i) => weightReadout(chart, i, t, fmt)}
      table={weightTable(chart, t, fmt)}
    />
  )
}
