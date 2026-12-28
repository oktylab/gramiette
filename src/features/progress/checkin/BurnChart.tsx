'use client'
import type { ReactElement } from 'react'
import { LineChart } from '@/components/charts'
import type { EnergyDay } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'
import { round10 } from '@/rules/energy/propose'

const DAYS = 90
// kcal. A calm month does not look like a storm.
const LEAST_HEIGHT = 300

interface BurnChartProps {
  points: EnergyDay[]
}

export function BurnChart({ points }: BurnChartProps): ReactElement | null {
  const { t, fmt } = useApp()
  const shown = points.slice(-DAYS)
  if (shown.length < 2) return null
  const values = (kcalOf: (point: EnergyDay) => number): number[] =>
    shown.map((point) => fmt.energyValue(kcalOf(point)))
  return (
    <div className="mt-4">
      <LineChart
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
        least={fmt.energyValue(LEAST_HEIGHT)}
        height={150}
      />
    </div>
  )
}
