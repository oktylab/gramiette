import { type Area, areaAround, isInArea } from '@/page/atlas/offline/area'
import type { Place } from '@/rules/activity/line/line'

const FROM_ZOOM = 7.5

interface Lying {
  middle: Place
  zoom: number
  chosen: Area | null
  begun: Area[]
  has: (place: Place) => boolean
}

export function areaUnder({ middle, zoom, chosen, begun, has }: Lying): Area | null {
  if (chosen) return chosen
  if (zoom < FROM_ZOOM) return null
  return begun.find((area) => isInArea(area, middle)) ?? (has(middle) ? null : areaAround(middle))
}
