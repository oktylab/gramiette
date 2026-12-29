'use client'
import type { ReactElement } from 'react'
import { LineChart } from '@/components/charts'
import type { MeasureKind } from '@/domain/body'
import { addDays, eachDate } from '@/domain/days'
import { along } from '@/features/progress/along'
import type { Measurements } from '@/features/progress/data/useMeasurements'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { DAYS, MOST_DOTS } from './KindChart.const'

interface KindChartProps {
  kind: MeasureKind
  measured: Measurements
}

export function KindChart({ kind, measured }: KindChartProps): ReactElement {
  const { t, fmt } = useApp()
  const items = measured.of(kind)
  // A month at least, so that one measurement stands somewhere.
  const today = localISO()
  const month = addDays(today, 1 - DAYS)
  const first = items[0]?.date ?? month
  const dates = eachDate(first < month ? first : month, today)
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
