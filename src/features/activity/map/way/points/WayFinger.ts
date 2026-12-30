import type { Map as Canvas, MapMouseEvent, MapTouchEvent } from 'maplibre-gl'
import type { Place } from '@/rules/activity/distance'
import type { WayTouch } from '@/features/activity/map/mapView'
import type { WayDrawing } from '@/features/activity/map/way/WayDrawing'

type Touch = MapMouseEvent | MapTouchEvent

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A tap on the way says what is meant. A finger that begins on the point that is taken moves the point, and the map under it
// stays.
export class WayFinger {
  private readonly map: Canvas
  private readonly drawing: WayDrawing
  private readonly touch: () => WayTouch | null | undefined
  // Where the finger is, once it moved.
  private to: Place | null = null
  private isHeld = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, drawing: WayDrawing, touch: () => WayTouch | null | undefined) {
    this.map = map
    this.drawing = drawing
    this.touch = touch
    for (const name of ['mousedown', 'touchstart'] as const) map.on(name, this.begin)
    for (const name of ['mousemove', 'touchmove'] as const) map.on(name, this.move)
    for (const name of ['mouseup', 'touchend'] as const) map.on(name, this.end)
    map.on('touchcancel', this.drop)
    map.on('click', this.tap)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    for (const name of ['mousedown', 'touchstart'] as const) this.map.off(name, this.begin)
    for (const name of ['mousemove', 'touchmove'] as const) this.map.off(name, this.move)
    for (const name of ['mouseup', 'touchend'] as const) this.map.off(name, this.end)
    this.map.off('touchcancel', this.drop)
    this.map.off('click', this.tap)
  }

  private readonly tap = ({ point, lngLat }: MapMouseEvent): void => {
    const { id, isPoint } = this.drawing.pick(point)
    this.touch()?.tapped(id, isPoint, { lat: lngLat.lat, lon: lngLat.lng })
  }

  private readonly begin = (event: Touch): void => {
    // a second finger wants the map
    const isOne = !('points' in event) || event.points.length === 1
    this.isHeld = isOne && this.drawing.isOnTaken(event.point)
    this.to = null
    if (this.isHeld) event.preventDefault()
  }

  private readonly move = (event: Touch): void => {
    if (!this.isHeld) return
    event.preventDefault()
    this.to = { lat: event.lngLat.lat, lon: event.lngLat.lng }
    this.drawing.drag(this.to)
  }

  private readonly end = (): void => {
    if (this.isHeld && this.to) this.touch()?.put(this.to)
    this.drop()
  }

  private readonly drop = (): void => {
    this.isHeld = false
    this.to = null
  }
}
