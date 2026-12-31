import type { ReactElement } from 'react'
import { along } from '@/frontend/features/progress/utils/charts/progressValues'
import { ChartLines } from '@/frontend/components/charts/ChartLines'
import type { MeasureKind } from '@/shared/enums/body'
import { addDays, eachDate } from '@/shared/utils/days'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { BodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressKindChartProps {
  kind: MeasureKind
  measured: BodyMeasurements
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressKindChart({ kind, measured }: ProgressKindChartProps): ReactElement {
  const { t, fmt } = useApp()
  const items = measured.of(kind)
  const today = clockCalendar.localISO()
  const month = addDays(today, -29)
  const first = items[0]?.date ?? month
  const dates = eachDate(first < month ? first : month, today)
  const values = along(dates, items, (item) => measured.toShown(kind, item.value))
  return (
    <div className="mt-16">
      <ChartLines
        label={t(`progress.kind.${kind}`)}
        dates={dates}
        lines={[{ values }]}
        dots={items.length <= 30 ? values : undefined}
        format={(value) => `${fmt.num(value, 1)} ${measured.unit(kind)}`}
        axis={(value) => fmt.num(value, 1)}
        least={2}
        height={160}
      />
    </div>
  )
}
