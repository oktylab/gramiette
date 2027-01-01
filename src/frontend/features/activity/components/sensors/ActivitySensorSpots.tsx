import type { ReactElement } from 'react'
import { ACTIVITY_SENSOR_CHART } from '@/frontend/features/activity/config/activitySensors'
import { useActivityWayInk } from '@/frontend/features/activity/hooks/map/useActivityWayInk'
import type { ActivityCharted } from '@/frontend/features/activity/schemas/activityCharts'
import { ghostWave } from '@/frontend/features/activity/utils/graph/activityGhost'
import { type ActivitySensorPlot, mostOver } from '@/frontend/features/activity/utils/sensors/activitySensorPlot'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySensorSpotsProps {
  chart: ActivityCharted
  plot: ActivitySensorPlot
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySensorSpots({ chart, plot }: ActivitySensorSpotsProps): ReactElement {
  const { heard, ink: own, wave, range } = chart
  const ink = useActivityWayInk()
  const { heightPx, edgePx, spot } = ACTIVITY_SENSOR_CHART
  const count = Math.max(1, Math.floor(plot.width / spot.apartPx))
  const most = mostOver(heard, plot, count)
  const [first, last] = [most.findIndex((value) => value !== null), most.findLastIndex((value) => value !== null)]
  const isGhost = (i: number): boolean => last < 0 || (plot.isShort && (i < first || i > last))
  return (
    <>
      {most.map((value, i) => {
        if (value === null && !isGhost(i)) return null
        const share = value === null ? ghostWave((i + 0.5) / count, wave) * 0.7 : value / range.high
        const tall = spot.barPx + share * (heightPx - edgePx - spot.barPx)
        const color = own ? ink[own] : 'var(--color-label-2)'
        return (
          <rect
            key={i}
            x={(i + 0.5) * (plot.width / count) - spot.barPx / 2}
            y={heightPx - tall}
            width={spot.barPx}
            height={tall}
            rx={spot.barPx / 2}
            fill={value === null ? 'var(--color-card-3)' : color}
          />
        )
      })}
    </>
  )
}
