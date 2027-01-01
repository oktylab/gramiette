import type { ReactElement } from 'react'
import { ACTIVITY_SENSOR_CHART } from '@/frontend/features/activity/config/activitySensors'
import { ghostLines } from '@/frontend/features/activity/utils/graph/activityGhost'
import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { type ActivitySensorPlot, sensorYOf } from '@/frontend/features/activity/utils/sensors/activitySensorPlot'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityGhostLinesProps {
  wave: number | undefined
  known: UiPoint[]
  plot: ActivitySensorPlot
  isHill: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityGhostLines({ wave, known, plot, isHill }: ActivityGhostLinesProps): ReactElement {
  const { width, isShort } = plot
  const lines = ghostLines(wave, known, { width, isShort, yOf: (share) => sensorYOf({ low: 0, high: 1 }, share) })
  return (
    <g className="text-card-3">
      {lines.map((spots, i) => {
        const path = spots.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
        return (
          <g key={i}>
            {isHill && (
              <path
                className="fill-current opacity-40"
                d={`M${path}V${ACTIVITY_SENSOR_CHART.heightPx}H${spots[0]?.x.toFixed(1) ?? 0}Z`}
              />
            )}
            <path
              className="fill-none stroke-current stroke-3 [stroke-linecap:round] [stroke-linejoin:round]"
              d={`M${path}`}
            />
          </g>
        )
      })}
    </g>
  )
}
