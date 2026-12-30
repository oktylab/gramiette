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
  /** the largest first */
  towns: Place[]
  has: (place: Place) => boolean
  /** there is a pin on it already */
  hasPin: (place: Place) => boolean
  /** where a place is on the screen */
  at: (place: Place) => Point
}

// px that a new pin keeps from the others, so that few of them stand there
const NEW_APART = 190
// One that stands there already only goes when a finger could take it for another, or it would come and go with every zoom.
const KEPT_APART = 110

// Where the pins stand: on what is meant, and on the towns that are not on the phone. None on a place that comes with
// another one.
export function pinsOnMap({ begun, meant, towns, has, hasPin, at }: Lying): Area[] {
  const pins = [...begun]
  const isNew = (place: Place): boolean => !has(place) && !pins.some((pin) => isInArea(pin, place))
  const hasRoom = (place: Place): boolean => {
    const here = at(place)
    const apart = hasPin(place) ? KEPT_APART : NEW_APART
    return pins.map(at).every(({ x, y }) => Math.hypot(x - here.x, y - here.y) >= apart)
  }
  for (const area of meant) if (isNew(area)) pins.push(area)
  for (const town of towns) if (isNew(town) && hasRoom(town)) pins.push(areaAround(town))
  return pins
}
