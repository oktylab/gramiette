import type { Map as Canvas, MapMouseEvent } from 'maplibre-gl'
import { MAP_AREA_PINS } from '@/frontend/config/map/mapOffline'
import { EventAfterPause } from '@/frontend/services/events/EventAfterPause'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapTap {
  private readonly canvas: Canvas
  private readonly alone: EventAfterPause
  private readonly heard: { unsubscribe: () => void }[]
  private last: MapMouseEvent | null = null
  private isSecond = false
  private pressed = -Infinity

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas, tapped: (event: MapMouseEvent) => void) {
    this.canvas = canvas
    this.alone = new EventAfterPause(() => {
      if (this.last) tapped(this.last)
    }, MAP_AREA_PINS.aloneMs)
    canvas.getCanvas().addEventListener('pointerdown', this.press)
    this.heard = [canvas.on('click', this.tap), canvas.on('movestart', this.drop)]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    this.drop()
    this.canvas.getCanvas().removeEventListener('pointerdown', this.press)
    for (const one of this.heard) one.unsubscribe()
  }

  private readonly press = ({ timeStamp }: PointerEvent): void => {
    this.isSecond = timeStamp - this.pressed < MAP_AREA_PINS.aloneMs
    this.pressed = timeStamp
    this.drop()
  }

  private readonly tap = (event: MapMouseEvent): void => {
    if (this.isSecond || event.originalEvent.target !== this.canvas.getCanvas()) return
    this.last = event
    this.alone.soon()
  }

  private readonly drop = (): void => this.alone.stop()
}
