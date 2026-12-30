import { clamp } from '@/domain/numbers'
import { FingerSpeed } from '@/page/gestures/FingerSpeed'
import { type Dragged, followFinger, swallowClick } from '@/page/gestures/followFinger'
import { capturePointer } from '@/page/gestures/pointer'
import { type Moving, spring } from '@/page/gestures/spring'
import { howLow, type PanelStop, slide, stopAfter, type StopAt } from './panelStops'

const SLOP_PX = 6

interface Drag {
  x: number
  y: number
  from: number
  isMoving: boolean
  speed: FingerSpeed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class PanelMotion {
  private readonly panel: HTMLElement
  private readonly page: HTMLElement
  private foot: HTMLElement | null = null
  private readonly settled: (stop: PanelStop) => void
  private moving: Moving | null = null
  private drag: Drag | null = null
  private at = 0
  private stops: StopAt[] = []
  private readonly dragged: Dragged = { was: false }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(page: HTMLElement, panel: HTMLElement, settled: (stop: PanelStop) => void) {
    this.page = page
    this.panel = panel
    this.settled = settled
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  place(at: number, stops: StopAt[], isFirst: boolean): void {
    this.stops = stops
    if (at > 0) this.panel.querySelector('.act-body')?.scrollTo(0, 0)
    if (isFirst) this.moveTo(at)
    else this.goTo(at, 0)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  follow(): () => void {
    this.foot = this.page.querySelector('.act-foot')
    const { panel, foot, start, move, end, dragged } = this
    const over = new AbortController()
    const { signal } = over
    for (const part of foot ? [panel, foot] : [panel]) {
      followFinger(part, { down: start, move, up: end }, { signal })
      swallowClick(part, signal, dragged)
    }
    const scrolled = ({ target }: Event): void => {
      panel.toggleAttribute('data-scrolled', target instanceof Element && target.scrollTop > 0)
    }
    panel.addEventListener('scroll', scrolled, { capture: true, passive: true, signal })
    return () => {
      this.moving?.stop()
      over.abort()
      this.page.style.removeProperty('--low')
    }
  }

  private readonly start = ({ clientX, clientY, target, isPrimary }: PointerEvent): void => {
    this.dragged.was = false
    if (this.stops.length < 2 || !isPrimary || (this.at <= 0 && this.isScrolled(target))) return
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
      if (aside > Math.abs(down) || (drag.from <= 0 && down < 0)) {
        this.drag = null
        return
      }
      drag.isMoving = true
      drag.y = clientY
      if (currentTarget instanceof HTMLElement) capturePointer(currentTarget, pointerId)
    }
    this.moveTo(clamp(drag.from + clientY - drag.y, this.stops[0]?.at ?? 0, this.stops.at(-1)?.at ?? 0))
  }

  private readonly end = (): void => {
    const { drag } = this
    this.drag = null
    if (!drag) return
    const speed = drag.isMoving ? drag.speed.read() : 0
    if (!drag.isMoving) return
    this.dragged.was = true
    const next = stopAfter(this.stops, this.at, speed)
    if (!next) return
    this.goTo(next.at, speed)
    this.settled(next.stop)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private goTo(to: number, speed: number): void {
    const from = this.moving?.stop() ?? this.at
    this.at = to
    if (from === to) return this.moveTo(to)
    const parts = [this.panel, ...this.riders()].map((el) => ({ el, draw: slide }))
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
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private riders(): HTMLElement[] {
    return [...this.page.querySelectorAll<HTMLElement>('.act-line, .act-credit')]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tell(at: number): void {
    this.page.style.setProperty('--at', `${at}px`)
    this.page.style.setProperty('--low', String(howLow(this.stops, at)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isScrolled(target: EventTarget | null): boolean {
    const body = target instanceof Element ? target.closest('.act-body') : null
    return !!body && body.scrollTop > 0
  }
}
