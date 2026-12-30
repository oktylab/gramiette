import type { PanelStop } from './heights'

export interface StopAt {
  stop: PanelStop
  /** px below the highest one */
  at: number
}

// px a second: let go faster than this, and it goes where the finger went
const FLICK = 500

// Where the panel goes from `at` when a finger lets go of it: the next one that way, or slowly, the nearest.
export function stopAfter(stops: StopAt[], at: number, speed: number): StopAt | undefined {
  if (speed > FLICK) return stops.find((one) => one.at >= at) ?? stops.at(-1)
  if (speed < -FLICK) return stops.findLast((one) => one.at <= at) ?? stops[0]
  return stops.toSorted((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0]
}
