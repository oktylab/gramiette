import { ACTIVITY_GRAPH } from '@/frontend/features/activity/config/activityGraph'
import { ghostWave } from '@/frontend/features/activity/utils/graph/activityGhost'
import { type ActivityGraphBar, barsOver, topSpeed } from '@/frontend/features/activity/utils/parts/activityWayBars'
import type { MapShownWay } from '@/frontend/schemas/map/mapView'
import { metresAlong } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityGraphSpan {
  from: number
  end: number
  span: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function graphSpan(t: number[], end: number): ActivityGraphSpan {
  const from = Math.min(end, t[0] ?? 0)
  return { from, end, span: Math.max(ACTIVITY_GRAPH.leastSeconds, end - from) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function routeBars(
  way: MapShownWay | null,
  { from, end, span }: ActivityGraphSpan,
  width: number,
): ActivityGraphBar[] {
  const count = Math.max(1, Math.floor(width / ACTIVITY_GRAPH.apartPx))
  const gone = way
    ? barsOver({ track: way.track, along: metresAlong(way.track), parts: way.parts }, from, from + span, count)
    : Array.from({ length: count }, (): ActivityGraphBar => ({ is: 'none', kmh: 0, share: 0 }))
  const most = topSpeed(gone)
  return gone.map((bar, i) => {
    const share = (i + 0.5) / count
    return from + share * span > end ? { ...bar, is: 'ahead', kmh: most * ghostWave(share) } : bar
  })
}
