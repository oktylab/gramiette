import { AREA } from '@/config/offlineMap'
import { type Area, areaAround, isInArea } from '@/page/map/offline/area'
import { squareAt } from '@/page/map/square'
import type { Place } from '@/rules/activity/distance'

// The areas that a way still needs, as few as it takes. Each lies around a place of the way, so that its pin stands on it.
export function missingOnWay(places: Place[], has: (place: Place) => boolean): Area[] {
  // one place of each square is enough, however long the way is
  const squares = new Map(
    places.map((place) => {
      const { x, y } = squareAt(place, AREA.zoom)
      return [`${x}/${y}`, place]
    }),
  )
  let left = [...squares.values()].filter((place) => !has(place))
  const areas: Area[] = []
  while (left.length) {
    const [first] = left
    if (!first) break
    // as far along as the first one still comes with it
    const around = left.map(areaAround).findLast((area) => isInArea(area, first)) ?? areaAround(first)
    areas.push(around)
    left = left.filter((place) => !isInArea(around, place))
  }
  return areas
}
