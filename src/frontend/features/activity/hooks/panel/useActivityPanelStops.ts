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
  onMore: ((isUp: boolean) => void) | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityPanelStops(
  heights: ActivityPanelHeights,
  isUp: boolean | undefined,
  onUp?: (isUp: boolean) => void,
): ActivityPanelStops {
  const [isDown, setIsDown] = useState(false)
  const onMore = heights.up > heights.half ? onUp : undefined
  const stops: ActivityPanelStop[] = onMore ? ['up', 'half'] : ['half']
  if (heights.down < heights.half) stops.push('down')
  const low = isDown && stops.includes('down') ? 'down' : 'half'
  const stop = isUp && onMore ? 'up' : low
  const isMore = stop !== stops[0]
  function goTo(next: ActivityPanelStop): void {
    setIsDown(next === 'down')
    if ((next === 'up') !== !!isUp) onUp?.(next === 'up')
  }
  return {
    stops,
    stop,
    goTo,
    isMore,
    onMore,
    tap: () => goTo(stops[stops.indexOf(stop) + (isMore ? -1 : 1)] ?? 'half'),
  }
}
