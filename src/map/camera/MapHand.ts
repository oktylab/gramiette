import type { Map as Canvas } from 'maplibre-gl'
import type { Hand, Touched } from '@/map/mapView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapHand {
  now: Hand = 'off'
  isHeld = false
  private readonly isLive: () => boolean
  private readonly changed: (hand: Hand) => void

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas, isLive: () => boolean, changed: (hand: Hand) => void) {
    this.isLive = isLive
    this.changed = changed
    canvas.on('dragstart', this.drag)
    canvas.on('rotatestart', this.turn)
    canvas.on('pitchstart', this.lean)
    for (const name of ['touchstart', 'touchend', 'touchcancel'] as const) canvas.on(name, this.hold)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get isWithDot(): boolean {
    return !this.isHeld && this.now !== 'away' && this.now !== 'sent'
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  set(hand: Hand): void {
    if (hand === this.now) return
    this.now = hand
    this.changed(hand)
  }

  private readonly drag = ({ originalEvent }: Touched): void => {
    const isTwo = originalEvent instanceof TouchEvent && originalEvent.touches.length > 1
    if (!isTwo || !this.isLive()) this.set('away')
    else if (this.now === 'off') this.set('turned')
  }

  private readonly turn = ({ originalEvent }: Touched): void => {
    if (originalEvent && (this.now === 'off' || this.now === 'ahead')) this.set('turned')
  }

  private readonly lean = ({ originalEvent }: Touched): void => {
    if (originalEvent && this.now === 'off') this.set('turned')
  }

  private readonly hold = ({ originalEvent }: { originalEvent: TouchEvent }): void => {
    this.isHeld = originalEvent.touches.length > 0
  }
}
