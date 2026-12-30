import { type Area, areaAround, isInArea } from '@/page/map/offline/area'
import type { Place } from '@/rules/activity/distance'

interface Lying {
  middle: Place
  zoom: number
  /** the one whose sheet is open */
  chosen: Area | null
  /** on their way to the phone, or cut off */
  begun: Area[]
  has: (place: Place) => boolean
}

// From here on a square is large enough to be chosen.
const FROM_ZOOM = 7.5

// The area that the pin in the middle of the map means: the one that is open, or else the one that lies under it. None over
// what is on the phone, and from far away.
export function areaUnder({ middle, zoom, chosen, begun, has }: Lying): Area | null {
  if (chosen) return chosen
  if (zoom < FROM_ZOOM) return null
  return begun.find((area) => isInArea(area, middle)) ?? (has(middle) ? null : areaAround(middle))
}
