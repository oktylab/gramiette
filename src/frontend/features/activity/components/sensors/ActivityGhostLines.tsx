import type { ReactElement } from 'react'
import { ACTIVITY_GHOST } from '@/frontend/features/activity/config/activityGraph'
import { ACTIVITY_SENSOR_CHART } from '@/frontend/features/activity/config/activitySensors'
import { ghostLine } from '@/frontend/features/activity/utils/graph/activityGhost'
import {
  type ActivitySensorPlot,
  ghostFrom,
  sensorYOf,
} from '@/frontend/features/activity/utils/sensors/activitySensorPlot'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGhostLinesProps {
  wave: number | undefined
  isKnown: boolean
  plot: ActivitySensorPlot
  isHill: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityGhostLines({ wave, isKnown, plot, isHill }: ActivityGhostLinesProps): ReactElement | null {
  const from = ghostFrom(plot, isKnown) + (isKnown ? ACTIVITY_GHOST.gapPx : 0)
  const spots = ghostLine(wave, { from, width: plot.width, yOf: (share) => sensorYOf({ low: 0, high: 1 }, share) })
  if (!spots.length) return null
  const path = spots.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
  return (
    <g className="text-card-3">
      {isHill && (
        <path
          className="fill-current opacity-40"
          d={`M${path}V${ACTIVITY_SENSOR_CHART.heightPx}H${from.toFixed(1)}Z`}
        />
      )}
      <path
        className="fill-none stroke-current stroke-3 [stroke-linecap:round] [stroke-linejoin:round]"
        d={`M${path}`}
      />
    </g>
  )
}
