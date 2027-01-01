import type { ReactElement } from 'react'
import { ACTIVITY_SENSOR_CHART } from '@/frontend/features/activity/config/activitySensors'
import { useActivityWayInk } from '@/frontend/features/activity/hooks/map/useActivityWayInk'
import type { ActivityCharted } from '@/frontend/features/activity/schemas/activityCharts'
import { ghostWave } from '@/frontend/features/activity/utils/graph/activityGhost'
import {
  type ActivitySensorPlot,
  sensorBars,
  ghostFrom,
} from '@/frontend/features/activity/utils/sensors/activitySensorPlot'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySensorSpotsProps {
  chart: ActivityCharted
  plot: ActivitySensorPlot
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySensorSpots({ chart, plot }: ActivitySensorSpotsProps): ReactElement {
  const { ink: own, wave } = chart
  const ink = useActivityWayInk()
  const { heightPx, edgePx, spot } = ACTIVITY_SENSOR_CHART
  const tallOf = (share: number): { y: number; height: number } => {
    const height = spot.barPx + share * (heightPx - edgePx - spot.barPx)
    return { y: heightPx - height, height }
  }
  const count = Math.max(1, Math.floor(plot.width / spot.apartPx))
  const bars = sensorBars(chart, plot, count)
  const apart = plot.width / count
  const from = ghostFrom(
    plot,
    bars.some((share) => share !== null),
  )
  return (
    <>
      {bars.map((known, i) => {
        if (known === null && (i + 0.5) * apart < from) return null
        const share = known?.all ?? ghostWave((i + 0.5) / count, wave) * 0.7
        const color = own ? ink[own] : 'var(--color-label-2)'
        const isMore = known && known.single < known.all
        const bar = { x: (i + 0.5) * apart - spot.barPx / 2, width: spot.barPx, rx: spot.barPx / 2 }
        return (
          <g key={i} fill={known ? color : 'var(--color-card-3)'}>
            <rect {...bar} {...tallOf(share)} opacity={isMore ? spot.moreOpacity : undefined} />
            {isMore && !!known.single && <rect {...bar} {...tallOf(known.single)} />}
          </g>
        )
      })}
    </>
  )
}
