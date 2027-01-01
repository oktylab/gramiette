import type { UiPoint } from '@/frontend/schemas/uiShapes'
import type { Map as Canvas, MapMouseEvent, MapTouchEvent, Subscription } from 'maplibre-gl'
import { MAP_HANDLES } from '@/frontend/config/map/mapHandles'
import { mapApart } from '@/frontend/utils/map/mapApart'
import type { MapWayTouch } from '@/frontend/schemas/map/mapView'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import type { MapWayDrawing } from './MapWayDrawing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Touch = MapMouseEvent | MapTouchEvent

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapWayFinger {
  private readonly drawing: MapWayDrawing
  private readonly heard: Subscription[]
  private readonly touch: () => MapWayTouch | null | undefined
  private isHeld = false
  private from: UiPoint | null = null
  private isOwnTap = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, drawing: MapWayDrawing, touch: () => MapWayTouch | null | undefined) {
    this.drawing = drawing
    this.touch = touch
    this.heard = [
      ...(['mousedown', 'touchstart'] as const).map((name) => map.on(name, this.begin)),
      ...(['mousemove', 'touchmove'] as const).map((name) => map.on(name, this.move)),
      ...(['mouseup', 'touchend'] as const).map((name) => map.on(name, this.end)),
      map.on('touchcancel', this.drop),
      map.on('click', this.tap),
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    for (const one of this.heard) one.unsubscribe()
  }

  private readonly tap = ({ point }: MapMouseEvent): void => {
    if (this.isOwnTap) return
    this.drawing.forget()
    const id = this.drawing.pick(point)
    if (id !== null) this.touch()?.tapped(id)
  }

  private readonly begin = (event: Touch): void => {
    const isOne = !('points' in event) || event.points.length === 1
    if (this.isHeld) this.drop()
    this.isHeld = isOne && !!this.touch() && this.drawing.take(event.point)
    this.isOwnTap = this.isHeld
    if (!this.isHeld) return
    this.from = event.point
    event.preventDefault()
    phoneHaptics.feel('step')
  }

  private readonly move = (event: Touch): void => {
    if (!this.isHeld) return
    event.preventDefault()
    if (this.from && mapApart(event.point, this.from) < MAP_HANDLES.stillPx) return
    this.from = null
    this.drawing.pull(event.point)
  }

  private readonly end = (event: Touch): void => {
    if (!this.isHeld) return
    if (event.originalEvent.cancelable) event.originalEvent.preventDefault()
    this.isHeld = false
    const shaped = this.drawing.letGo()
    if (shaped && !this.touch()?.shaped(shaped)) this.drawing.drop()
  }

  private readonly drop = (): void => {
    this.isHeld = false
    this.drawing.drop()
  }
}
