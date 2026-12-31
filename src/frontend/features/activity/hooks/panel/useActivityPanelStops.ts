import { useState } from 'react'
import type {
  ActivityPanelHeights,
  ActivityPanelStop,
} from '@/frontend/features/activity/utils/view/activityPanelStops'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityPanelStops {
  stops: ActivityPanelStop[]
  stop: ActivityPanelStop
  goTo: (stop: ActivityPanelStop) => void
  tap: () => void
  isMore: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityPanelStops(
  heights: ActivityPanelHeights,
  isUp: boolean,
  onUp?: (isUp: boolean) => void,
): ActivityPanelStops {
  const [isDown, setIsDown] = useState(false)
  const stops: ActivityPanelStop[] = onUp ? ['up', 'half'] : ['half']
  if (heights.down < heights.half) stops.push('down')
  const low = isDown && stops.includes('down') ? 'down' : 'half'
  const stop = isUp ? 'up' : low
  const isMore = stop !== stops[0]
  function goTo(next: ActivityPanelStop): void {
    setIsDown(next === 'down')
    if ((next === 'up') !== isUp) onUp?.(next === 'up')
  }
  return { stops, stop, goTo, isMore, tap: () => goTo(stops[stops.indexOf(stop) + (isMore ? -1 : 1)] ?? 'half') }
}
