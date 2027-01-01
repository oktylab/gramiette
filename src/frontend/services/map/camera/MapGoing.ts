import type { Map as Canvas } from 'maplibre-gl'
import { MAP_FOLLOW } from '@/frontend/config/map/mapCamera'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import { mapBearing } from '@/frontend/utils/map/mapBearing'
import { mapApart } from '@/frontend/utils/map/mapApart'
import { pointOf } from './mapCamera'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapGoing {
  private readonly canvas: Canvas
  private last = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas) {
    this.canvas = canvas
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  to(place: LinePlace, heading: number | null): boolean {
    const now = performance.now()
    const ms = now - this.last > MAP_FOLLOW.restMs ? MAP_FOLLOW.pictureMs : now - this.last
    this.last = now
    const lies = this.canvas.getBearing()
    const bearing = heading === null ? lies : mapBearing(lies, heading, ms)
    const center = this.middleFor(place)
    if (!center && bearing === lies) return false
    this.canvas.jumpTo({ bearing, ...(center && { center }) })
    return true
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private middleFor(place: LinePlace): [number, number] | null {
    const { canvas } = this
    const middle = canvas.getCenter()
    const [at, to] = [canvas.project(middle), canvas.project(pointOf(place))]
    const off = mapApart(to, at)
    if (off < MAP_FOLLOW.leastPx) return null
    const { clientWidth, clientHeight } = canvas.getCanvas()
    const isNear = off <= MAP_FOLLOW.nearPx || off > clientWidth + clientHeight
    const share = isNear ? 1 : MAP_FOLLOW.share
    return [middle.lng + (place.lon - middle.lng) * share, middle.lat + (place.lat - middle.lat) * share]
  }
}
