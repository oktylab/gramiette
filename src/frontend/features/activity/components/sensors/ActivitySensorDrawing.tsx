import { memo, type ReactElement } from 'react'
import { ActivitySensorLines } from './ActivitySensorLines'
import { ActivitySensorSpots } from './ActivitySensorSpots'
import { ActivityGraphBars } from '@/frontend/features/activity/components/graph/ActivityGraphBars'
import { ACTIVITY_GRAPH } from '@/frontend/features/activity/config/activityGraph'
import { ACTIVITY_SENSOR_CHART } from '@/frontend/features/activity/config/activitySensors'
import type { ActivityCharted } from '@/frontend/features/activity/schemas/activityCharts'
import { routeBars } from '@/frontend/features/activity/utils/graph/activityRouteBars'
import type { ActivitySensorPlot } from '@/frontend/features/activity/utils/sensors/activitySensorPlot'
import type { MapShownWay } from '@/frontend/schemas/map/mapView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySensorDrawingProps {
  chart: ActivityCharted
  way: MapShownWay | null
  plot: ActivitySensorPlot
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ActivitySensorDrawing = memo(function ActivitySensorDrawing({
  chart,
  way,
  plot,
}: ActivitySensorDrawingProps): ReactElement {
  const { heightPx, sidePx } = ACTIVITY_SENSOR_CHART
  const { width } = plot
  const wide = width + 2 * sidePx
  return (
    <svg x={-sidePx} width={wide} height={heightPx} viewBox={`${-sidePx} 0 ${wide} ${heightPx}`}>
      {chart.look === 'route' && (
        <ActivityGraphBars bars={routeBars(way, plot, width)} width={width} size={{ ...ACTIVITY_GRAPH, heightPx }} />
      )}
      {chart.look === 'spots' && <ActivitySensorSpots chart={chart} plot={plot} />}
      {(chart.look === 'hill' || chart.look === 'line') && <ActivitySensorLines chart={chart} plot={plot} />}
    </svg>
  )
})
