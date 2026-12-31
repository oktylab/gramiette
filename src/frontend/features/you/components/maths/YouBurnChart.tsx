import type { ReactElement } from 'react'
import { ChartLines } from '@/frontend/components/charts/ChartLines'
import type { EnergyDay } from '@/shared/schemas/energy/energy'
import { round10 } from '@/shared/utils/numbers'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouBurnChartProps {
  points: EnergyDay[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouBurnChart({ points }: YouBurnChartProps): ReactElement | null {
  const { t, fmt } = useApp()
  const shown = points.slice(-90)
  if (shown.length < 2) return null
  const values = (kcalOf: (point: EnergyDay) => number): number[] =>
    shown.map((point) => fmt.energyValue(kcalOf(point)))
  return (
    <div className="mt-16">
      <ChartLines
        label={t('progress.burn')}
        dates={shown.map((point) => point.date)}
        lines={[{ values: values((point) => point.burn) }]}
        bands={[
          {
            low: values((point) => point.burn - point.burnDoubt),
            high: values((point) => point.burn + point.burnDoubt),
          },
        ]}
        format={(value) => `~${fmt.num(round10(value), 0)} ${fmt.energyUnit}`}
        axis={(value) => fmt.num(value, 0)}
        least={fmt.energyValue(300)}
        height={150}
      />
    </div>
  )
}
