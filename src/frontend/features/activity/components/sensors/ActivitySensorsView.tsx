import { type ReactElement, useMemo } from 'react'
import { ActivitySensorChart } from './ActivitySensorChart'
import { ActivitySensorsPlayBar } from './ActivitySensorsPlayBar'
import { ACTIVITY_SENSOR_CHART } from '@/frontend/features/activity/config/activitySensors'
import { useActivityMoment } from '@/frontend/features/activity/hooks/sensors/useActivityMoment'
import type { ActivitySensorsOf, ActivitySensorsShown } from '@/frontend/features/activity/schemas/activitySensors'
import { plotOf } from '@/frontend/features/activity/utils/sensors/activitySensorPlot'
import { useUiSize } from '@/frontend/hooks/ui/useUiSize'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySensorsViewProps {
  of: ActivitySensorsOf
  onSeen: ActivitySensorsShown['onSeen']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySensorsView({ of, onSeen }: ActivitySensorsViewProps): ReactElement {
  const [box, { width }] = useUiSize()
  const { charts, over, moment, hand, player } = useActivityMoment(of, onSeen)
  const px = Math.max(0, width - 2 * ACTIVITY_SENSOR_CHART.sidePx)
  const plot = useMemo(() => plotOf(px, over), [px, over])
  return (
    <div className="flex h-full flex-col">
      <div
        ref={box}
        data-panel-body=""
        className="-mx-6 no-scrollbar min-h-0 flex-1 touch-pan-y snap-y overflow-y-auto overscroll-contain mask-b-from-[calc(100%-20px)] px-6 not-data-scrolled:touch-pan-down"
      >
        {width > 0 &&
          charts.map((chart) => <ActivitySensorChart key={chart.of} {...{ chart, plot, moment, hand }} way={of.way} />)}
      </div>
      {player && <ActivitySensorsPlayBar player={player} />}
    </div>
  )
}
