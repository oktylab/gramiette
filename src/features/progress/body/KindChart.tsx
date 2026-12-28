'use client'
import type { ReactElement } from 'react'
import { LineChart } from '@/components/charts'
import type { MeasureKind } from '@/domain/body'
import { eachDate } from '@/domain/days'
import { along } from '@/features/progress/along'
import type { Measurements } from '@/features/progress/useMeasurements'
import { useApp } from '@/page/app/useApp'

const MOST_DOTS = 30

interface KindChartProps {
  kind: MeasureKind
  measured: Measurements
}

export function KindChart({ kind, measured }: KindChartProps): ReactElement | null {
  const { t, fmt } = useApp()
  const items = measured.of(kind)
  const first = items[0]
  const last = items.at(-1)
  if (!first || !last || first === last) return null
  const dates = eachDate(first.date, last.date)
  const values = along(dates, items, (item) => measured.toShown(kind, item.value))
  return (
    <div className="mt-4">
      <LineChart
        label={t(`progress.kind.${kind}`)}
        dates={dates}
        lines={[{ values }]}
        dots={items.length <= MOST_DOTS ? values : undefined}
        format={(value) => `${fmt.num(value, 1)} ${measured.unit(kind)}`}
        axis={(value) => fmt.num(value, 1)}
        least={2}
        height={160}
      />
    </div>
  )
}
