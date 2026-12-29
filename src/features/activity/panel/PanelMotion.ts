import { clamp } from '@/domain/numbers'
import { FingerSpeed } from '@/page/gestures/FingerSpeed'
import { capturePointer } from '@/page/gestures/capturePointer'
import { type Moving, spring } from '@/page/gestures/spring'

const SLOP_PX = 6
// px a second: let go faster than this, and it goes where the finger went
const FLICK = 500

const slide = (at: number): { transform: string } => ({ transform: `translateY(${at}px)` })

interface Drag {
  y: number
  from: number
  isMoving: boolean
  speed: FingerSpeed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The panel under the picture has two heights. `at` is how far it is below the higher one, in px.
export class PanelMotion {
  private readonly panel: HTMLElement
  private readonly settled: (isUp: boolean) => void
  private moving: Moving | null = null
  private drag: Drag | null = null
  private at = 0
  private low = 0
  private wasDragged = false
  // without anything more to show it stays where it is
  canPull = true

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(panel: HTMLElement, settled: (isUp: boolean) => void) {
    this.panel = panel
    this.settled = settled
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `low`: how far the lower height is below the higher one.
  place(isUp: boolean, low: number, isFirst: boolean): void {
    this.low = low
    if (isFirst) this.moveTo(isUp ? 0 : low)
    else this.goTo(isUp ? 0 : low, 0)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  follow(): () => void {
    const { panel, start, move, end, swallow } = this
    panel.addEventListener('pointerdown', start)
    panel.addEventListener('pointermove', move)
    panel.addEventListener('pointerup', end)
    panel.addEventListener('pointercancel', end)
    panel.addEventListener('click', swallow, { capture: true })
    return () => {
      this.moving?.stop()
      panel.removeEventListener('pointerdown', start)
      panel.removeEventListener('pointermove', move)
      panel.removeEventListener('pointerup', end)
      panel.removeEventListener('pointercancel', end)
      panel.removeEventListener('click', swallow, { capture: true })
    }
  }

  private readonly start = ({ clientY, target, isPrimary }: PointerEvent): void => {
    this.wasDragged = false
    // Up, its content scrolls under the finger, so only the handle moves it.
    if (!this.canPull || !isPrimary || (this.at <= 0 && !isHandle(target))) return
    this.at = this.moving?.stop() ?? this.at
    this.moving = null
    this.drag = { y: clientY, from: this.at, isMoving: false, speed: new FingerSpeed() }
    this.drag.speed.add(clientY)
  }

  private readonly move = ({ clientY, pointerId }: PointerEvent): void => {
    const { drag } = this
    if (!drag) return
    drag.speed.add(clientY)
    if (!drag.isMoving) {
      if (Math.abs(clientY - drag.y) < SLOP_PX) return
      drag.isMoving = true
      drag.y = clientY
      capturePointer(this.panel, pointerId)
    }
    this.moveTo(clamp(drag.from + clientY - drag.y, 0, this.low))
  }

  private readonly end = (): void => {
    const { drag } = this
    this.drag = null
    if (!drag) return
    const speed = drag.isMoving ? drag.speed.read() : 0
    const isUp = Math.abs(speed) > FLICK ? speed < 0 : this.at < this.low / 2
    if (!drag.isMoving) return
    this.wasDragged = true
    this.goTo(isUp ? 0 : this.low, speed)
    this.settled(isUp)
  }

  // The click that ends a drag means nothing.
  private readonly swallow = (event: MouseEvent): void => {
    if (!this.wasDragged) return
    this.wasDragged = false
    event.stopPropagation()
    event.preventDefault()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private goTo(to: number, speed: number): void {
    const from = this.moving?.stop() ?? this.at
    this.at = to
    if (from === to) return this.moveTo(to)
    this.moving = spring([{ el: this.panel, draw: slide }], { from, to, speed }, () => {
      this.moving = null
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private moveTo(at: number): void {
    this.at = at
    this.panel.style.transform = slide(at).transform
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isHandle(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('.act-grab') !== null
}
