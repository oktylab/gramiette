import type { Map as Canvas, MapMouseEvent, MapTouchEvent } from 'maplibre-gl'
import type { WayTouch } from '@/features/activity/map/mapView'
import { haptic } from '@/page/native/haptics'
import type { WayDrawing } from '@/features/activity/map/way/WayDrawing'

type Touch = MapMouseEvent | MapTouchEvent

// px a finger moves before it pulls: less is a tap
const STILL = 4

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A tap on the way says what is meant. A finger that begins on a dot of it pulls the line, and the map under it stays.
export class WayFinger {
  private readonly map: Canvas
  private readonly drawing: WayDrawing
  private readonly touch: () => WayTouch | null | undefined
  private isHeld = false
  // where it began on a dot, until it is known whether it pulls or taps
  private from: { x: number; y: number } | null = null
  // the tap that the map tells of after a finger on a dot is no tap on the way
  private isOwnTap = false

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

  private readonly tap = ({ point }: MapMouseEvent): void => {
    if (this.isOwnTap) return
    this.drawing.forget()
    const id = this.drawing.pick(point)
    if (id !== null) this.touch()?.tapped(id)
  }

  private readonly begin = (event: Touch): void => {
    // a second finger wants the map
    const isOne = !('points' in event) || event.points.length === 1
    if (this.isHeld) this.drop()
    this.isHeld = isOne && !!this.touch() && this.drawing.take(event.point)
    this.isOwnTap = this.isHeld
    if (!this.isHeld) return
    this.from = event.point
    event.preventDefault()
    haptic('step')
  }

  private readonly move = (event: Touch): void => {
    if (!this.isHeld) return
    event.preventDefault()
    if (this.from && Math.hypot(event.point.x - this.from.x, event.point.y - this.from.y) < STILL) return
    this.from = null
    this.drawing.pull(event.point)
  }

  private readonly end = (event: Touch): void => {
    if (!this.isHeld) return
    // or the browser goes on as if a mouse had pressed there too
    if (event.originalEvent.cancelable) event.originalEvent.preventDefault()
    this.isHeld = false
    const shaped = this.drawing.letGo()
    if (shaped) this.touch()?.shaped(shaped)
  }

  private readonly drop = (): void => {
    this.isHeld = false
    this.drawing.drop()
  }
}
