import { clamp } from '@/domain/numbers'
import { FingerSpeed } from '@/page/gestures/FingerSpeed'
import { capturePointer } from '@/page/gestures/capturePointer'
import { type Moving, spring } from '@/page/gestures/spring'

const SLOP_PX = 6
// px a second: let go faster than this, and it goes where the finger went
const FLICK = 500

const slide = (at: number): { transform: string } => ({ transform: `translateY(${at}px)` })

interface Drag {
  x: number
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
  private readonly page: HTMLElement
  // The button under the panel, which moves it as well.
  private foot: HTMLElement | null = null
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
  constructor(page: HTMLElement, panel: HTMLElement, settled: (isUp: boolean) => void) {
    this.page = page
    this.panel = panel
    this.settled = settled
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `low`: how far the lower height is below the higher one.
  place(isUp: boolean, low: number, isFirst: boolean): void {
    this.low = low
    // down, nothing can be scrolled, and its beginning is what is seen
    if (!isUp) this.panel.querySelector('.act-body')?.scrollTo(0, 0)
    if (isFirst) this.moveTo(isUp ? 0 : low)
    else this.goTo(isUp ? 0 : low, 0)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  follow(): () => void {
    this.foot = this.page.querySelector('.act-foot')
    const { panel, foot, start, move, end, swallow } = this
    const over = new AbortController()
    const { signal } = over
    for (const part of foot ? [panel, foot] : [panel]) {
      part.addEventListener('pointerdown', start, { signal })
      part.addEventListener('pointermove', move, { signal })
      part.addEventListener('pointerup', end, { signal })
      part.addEventListener('pointercancel', end, { signal })
      part.addEventListener('click', swallow, { capture: true, signal })
    }
    const scrolled = ({ target }: Event): void => {
      panel.toggleAttribute('data-scrolled', target instanceof Element && target.scrollTop > 0)
    }
    panel.addEventListener('scroll', scrolled, { capture: true, passive: true, signal })
    return () => {
      this.moving?.stop()
      over.abort()
    }
  }

  private readonly start = ({ clientX, clientY, target, isPrimary }: PointerEvent): void => {
    this.wasDragged = false
    if (!this.canPull || !isPrimary || (this.at <= 0 && this.isScrolled(target))) return
    this.at = this.moving?.stop() ?? this.at
    this.moving = null
    this.drag = { x: clientX, y: clientY, from: this.at, isMoving: false, speed: new FingerSpeed() }
    this.drag.speed.add(clientY)
  }

  private readonly move = ({ clientX, clientY, pointerId, currentTarget }: PointerEvent): void => {
    const { drag } = this
    if (!drag) return
    drag.speed.add(clientY)
    if (!drag.isMoving) {
      const [aside, down] = [Math.abs(clientX - drag.x), clientY - drag.y]
      if (Math.max(aside, Math.abs(down)) < SLOP_PX) return
      // sideways it is a row that moves, and up already it is the list that scrolls
      if (aside > Math.abs(down) || (drag.from <= 0 && down < 0)) {
        this.drag = null
        return
      }
      drag.isMoving = true
      drag.y = clientY
      if (currentTarget instanceof HTMLElement) capturePointer(currentTarget, pointerId)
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
    const drawing = this.drawing()
    const parts = [
      ...[this.panel, ...this.riders()].map((el) => ({ el, draw: slide })),
      ...(drawing ? [{ el: drawing, draw: this.lift }] : []),
    ]
    this.tell(to)
    this.moving = spring(parts, { from, to, speed }, () => {
      this.moving = null
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private moveTo(at: number): void {
    this.at = at
    for (const el of [this.panel, ...this.riders()]) el.style.transform = slide(at).transform
    this.tell(at)
    const drawing = this.drawing()
    if (drawing) drawing.style.marginBottom = this.lift(at).marginBottom
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What stands on the edge of the panel and moves with it: the scale of the line, and who made the map.
  private riders(): HTMLElement[] {
    return [...this.page.querySelectorAll<HTMLElement>('.act-line, .act-credit')]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One that comes later finds its place by this.
  private tell(at: number): void {
    this.page.style.setProperty('--at', `${at}px`)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private drawing(): HTMLElement | null {
    return this.page.querySelector('.act-drawing')
  }

  // The drawing over the panel stays as wide as it is and gets lower by what is covered. A map lies still.
  private readonly lift = (at: number): { marginBottom: string } => ({ marginBottom: `${this.low - at}px` })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Up, a finger scrolls what is in the panel, and once that is at its top it pulls the panel down.
  private isScrolled(target: EventTarget | null): boolean {
    const body = target instanceof Element ? target.closest('.act-body') : null
    return !!body && body.scrollTop > 0
  }
}
