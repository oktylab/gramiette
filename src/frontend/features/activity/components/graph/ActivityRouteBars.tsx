import type { ReactElement } from 'react'
import { ActivityGraphBars } from './ActivityGraphBars'
import { ACTIVITY_GRAPH } from '@/frontend/features/activity/config/activityGraph'
import { graphSpan, routeBars } from '@/frontend/features/activity/utils/graph/activityRouteBars'
import { useUiSize } from '@/frontend/hooks/ui/useUiSize'
import type { MapShownWay } from '@/frontend/schemas/map/mapView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityRouteBarsProps {
  way: MapShownWay | null
  t: number[]
  end: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityRouteBars({ way, t, end }: ActivityRouteBarsProps): ReactElement {
  const [box, { width }] = useUiSize()
  return (
    <div ref={box} className="mt-14 mb-4 h-48" aria-hidden="true" data-seen>
      {width > 0 && (
        <svg className="block" width={width} height={ACTIVITY_GRAPH.heightPx}>
          <ActivityGraphBars bars={routeBars(way, graphSpan(t, end), width)} width={width} size={ACTIVITY_GRAPH} />
        </svg>
      )}
    </div>
  )
}
