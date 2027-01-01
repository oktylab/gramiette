import { ACTIVITY_CHARTS } from '@/frontend/features/activity/config/activityCharts'
import type { ActivityRecorded } from './activitySensed'
import type {
  ActivityChart,
  ActivityCharted,
  ActivityChartName,
  ActivityChartRange,
  ActivitySensed,
} from '@/frontend/features/activity/schemas/activityCharts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityCharted(
  sensed: Partial<Record<ActivityChartName, ActivitySensed>>,
  { isGrowing, sensors }: Pick<ActivityRecorded, 'isGrowing' | 'sensors'>,
): ActivityCharted[] {
  const all = ACTIVITY_CHARTS.map((chart) => {
    const said = sensed[chart.of] ?? { worked: [], heard: [] }
    const { worked, heard } = said
    const values = [...worked, ...heard].map(({ value }) => value)
    return { ...chart, ...said, range: rangeOf(chart.axis, values) }
  })
  return all.filter(
    (chart) =>
      (isGrowing && (chart.sensors?.some((one) => sensors.includes(one)) ?? true)) ||
      chart.leads.some((who) => chart[who].length),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rangeOf(axis: ActivityChart['axis'], values: number[]): ActivityChartRange {
  const most = values.reduce((high, value) => Math.max(high, value), values[0] ?? 0)
  if (!axis) return { low: 0, high: Math.max(1, most) }
  if ('upTo' in axis) return { low: 0, high: axis.upTo.find((step) => step >= most) ?? Math.ceil(most / 100) * 100 }
  const least = values.reduce((low, value) => Math.min(low, value), most)
  const spare = Math.max(0, axis.least - (most - least)) / 2
  return { low: least - spare, high: most + spare }
}
