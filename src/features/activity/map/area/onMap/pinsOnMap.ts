import { type Area, areaAround, isInArea } from '@/page/map/offline/area'
import type { Place } from '@/rules/activity/distance'

interface Point {
  x: number
  y: number
}

interface Lying {
  /** on their way to the phone, or cut off */
  begun: Area[]
  /** what somebody means already: the place they touched, where they are, and what their way leads over */
  meant: Area[]
  /** those whose names can be read, the largest first */
  towns: Place[]
  /** of what is seen; null from so far away that nobody means a place with it */
  middle: Place | null
  has: (place: Place) => boolean
  /** where a place is on the screen */
  at: (place: Place) => Point
  isSeen: (place: Place) => boolean
}

// px between two pins, so that a finger hits the one it means
const APART = 128

// Where the pins stand: on what is meant, and on the towns that can be read in the fog. None on a place that comes with
// another one. Whoever sees nothing but fog finds one in the middle.
export function pinsOnMap({ begun, meant, towns, middle, has, at, isSeen }: Lying): Area[] {
  const pins = [...begun]
  const isNew = (place: Place): boolean => !has(place) && !pins.some((pin) => isInArea(pin, place))
  const isNear = (place: Place): boolean => {
    const here = at(place)
    return pins.map(at).some(({ x, y }) => Math.hypot(x - here.x, y - here.y) < APART)
  }
  for (const area of meant) if (isNew(area)) pins.push(area)
  for (const town of towns) if (isNew(town) && !isNear(town)) pins.push(areaAround(town))
  if (middle && isNew(middle) && !pins.some(isSeen)) pins.push(areaAround(middle))
  return pins
}
