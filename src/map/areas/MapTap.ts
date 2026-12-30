import type { Map as Canvas, MapMouseEvent } from 'maplibre-gl'

const ALONE_MS = 300

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapTap {
  private readonly canvas: Canvas
  private readonly tapped: (event: MapMouseEvent) => void
  private waiting: ReturnType<typeof setTimeout> | null = null
  private isSecond = false
  private pressed = -Infinity

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas, tapped: (event: MapMouseEvent) => void) {
    this.canvas = canvas
    this.tapped = tapped
    canvas.getCanvas().addEventListener('pointerdown', this.press)
    canvas.on('click', this.tap)
    canvas.on('movestart', this.drop)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    this.drop()
    this.canvas.getCanvas().removeEventListener('pointerdown', this.press)
    this.canvas.off('click', this.tap)
    this.canvas.off('movestart', this.drop)
  }

  private readonly press = ({ timeStamp }: PointerEvent): void => {
    this.isSecond = timeStamp - this.pressed < ALONE_MS
    this.pressed = timeStamp
    this.drop()
  }

  private readonly tap = (event: MapMouseEvent): void => {
    if (this.isSecond || event.originalEvent.target !== this.canvas.getCanvas()) return
    this.waiting = setTimeout(() => {
      this.waiting = null
      this.tapped(event)
    }, ALONE_MS)
  }

  private readonly drop = (): void => {
    if (this.waiting) clearTimeout(this.waiting)
    this.waiting = null
  }
}
