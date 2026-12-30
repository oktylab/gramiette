import type { Map as Canvas } from 'maplibre-gl'
import type { Place } from '@/rules/activity/line/line'
import { bearingTo } from './bearingTo'
import { pointOf } from './camera'

const OFF = { least: 0.5, near: 3 }

const SHARE = 0.2

const PICTURE_MS = 16

const REST_MS = 100

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class GoingAlong {
  private readonly canvas: Canvas
  private last = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas) {
    this.canvas = canvas
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  to(place: Place, heading: number | null): boolean {
    const now = performance.now()
    const ms = now - this.last > REST_MS ? PICTURE_MS : now - this.last
    this.last = now
    const lies = this.canvas.getBearing()
    const bearing = heading === null ? lies : bearingTo(lies, heading, ms)
    const center = this.middleFor(place)
    if (!center && bearing === lies) return false
    this.canvas.jumpTo({ bearing, ...(center && { center }) })
    return true
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private middleFor(place: Place): [number, number] | null {
    const { canvas } = this
    const middle = canvas.getCenter()
    const [at, to] = [canvas.project(middle), canvas.project(pointOf(place))]
    const off = Math.hypot(to.x - at.x, to.y - at.y)
    if (off < OFF.least) return null
    const { clientWidth, clientHeight } = canvas.getCanvas()
    const isNear = off <= OFF.near || off > clientWidth + clientHeight
    const share = isNear ? 1 : SHARE
    return [middle.lng + (place.lon - middle.lng) * share, middle.lat + (place.lat - middle.lat) * share]
  }
}
