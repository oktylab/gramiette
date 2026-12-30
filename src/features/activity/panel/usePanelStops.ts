import { useState } from 'react'
import type { PanelHeights, PanelStop } from './heights'

interface PanelStops {
  /** where it can stand, the highest first */
  stops: PanelStop[]
  stop: PanelStop
  goTo: (stop: PanelStop) => void
  /** what a tap on the handle does: the next higher one, or from the highest one lower */
  tap: () => void
  /** a tap shows more */
  isMore: boolean
}

// Where the panel stands. Its screen only knows whether all of it is up, and that it is out of the way of the map stays here.
export function usePanelStops(heights: PanelHeights, isUp: boolean, onUp?: (isUp: boolean) => void): PanelStops {
  const [isDown, setDown] = useState(false)
  const stops: PanelStop[] = onUp ? ['up', 'half'] : ['half']
  if (heights.down < heights.half) stops.push('down')
  const low = isDown && stops.includes('down') ? 'down' : 'half'
  const stop = isUp ? 'up' : low
  const isMore = stop !== stops[0]
  function goTo(next: PanelStop): void {
    setDown(next === 'down')
    if ((next === 'up') !== isUp) onUp?.(next === 'up')
  }
  return { stops, stop, goTo, isMore, tap: () => goTo(stops[stops.indexOf(stop) + (isMore ? -1 : 1)] ?? 'half') }
}
