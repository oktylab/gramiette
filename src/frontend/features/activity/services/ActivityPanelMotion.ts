import { ACTIVITY_PANEL } from '@/frontend/features/activity/config/activityPanel'
import { shiftY } from '@/frontend/utils/gestures/gestureShift'
import { clamp } from '@/shared/utils/numbers'
import { GestureFingerSpeed } from '@/frontend/services/gestures/GestureFingerSpeed'
import {
  type GestureDragged,
  followFinger,
  swallowClick,
  capturePointer,
} from '@/frontend/services/gestures/gestureFollowFinger'
import { type GestureMoving, gestureSpring } from '@/frontend/services/gestures/gestureSpring'
import {
  howLow,
  type ActivityPanelStop,
  stopAfter,
  type ActivityPanelPlace,
} from '@/frontend/features/activity/utils/view/activityPanelStops'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityPanelPlaced {
  at: number
  up: number
  stops: ActivityPanelPlace[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Drag {
  x: number
  y: number
  from: number
  isMoving: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivityPanelMotion {
  private readonly panel: HTMLElement
  private readonly page: HTMLElement
  private readonly settled: (stop: ActivityPanelStop) => void
  private moving: GestureMoving | null = null
  private drag: Drag | null = null
  private speed = new GestureFingerSpeed()
  private at = 0
  private up = 0
  private stops: ActivityPanelPlace[] = []
  private readonly dragged: GestureDragged = { was: false }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(page: HTMLElement, panel: HTMLElement, settled: (stop: ActivityPanelStop) => void) {
    this.page = page
    this.panel = panel
    this.settled = settled
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  place({ at, up, stops }: ActivityPanelPlaced, isAtOnce: boolean): void {
    const grown = up - this.up
    this.stops = stops
    this.up = up
    if (at > 0) this.panel.querySelector('[data-panel-body]')?.scrollTo(0, 0)
    const speed = this.moving?.speed() ?? 0
    const from = this.moving?.stop() ?? this.at
    this.moving = null
    this.at = from + grown
    if (isAtOnce) this.moveTo(at)
    else this.goTo(at, speed)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  follow(): () => void {
    const { page, panel, start, move, end, dragged } = this
    const foot = page.querySelector<HTMLElement>('[data-panel-foot]')
    const over = new AbortController()
    const { signal } = over
    for (const part of foot ? [panel, foot] : [panel]) {
      followFinger(part, { down: start, move, up: end }, { signal })
      swallowClick(part, signal, dragged)
    }
    const scrolled = ({ target }: Event): void => {
      if (target instanceof Element) target.toggleAttribute('data-scrolled', target.scrollTop > 0)
    }
    panel.addEventListener('scroll', scrolled, { capture: true, passive: true, signal })
    return () => {
      this.moving?.stop()
      over.abort()
      page.style.removeProperty('--low')
    }
  }

  private readonly start = ({ clientX, clientY, target, isPrimary }: PointerEvent): void => {
    this.dragged.was = false
    if (this.stops.length < 2 || !isPrimary || (this.at <= 0 && this.isScrolled(target))) return
    this.at = this.moving?.stop() ?? this.at
    this.moving = null
    this.drag = { x: clientX, y: clientY, from: this.at, isMoving: false }
    this.speed = new GestureFingerSpeed()
    this.speed.add(clientY)
  }

  private readonly move = ({ clientX, clientY, pointerId, currentTarget }: PointerEvent): void => {
    const { drag } = this
    if (!drag) return
    this.speed.add(clientY)
    if (!drag.isMoving) {
      const [aside, down] = [Math.abs(clientX - drag.x), clientY - drag.y]
      if (Math.max(aside, Math.abs(down)) < ACTIVITY_PANEL.slopPx) return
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
    if (!drag?.isMoving) return
    const speed = this.speed.read()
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
    if (from === to || this.panel.dataset.floor) return this.moveTo(to)
    this.tell(to)
    this.moving = gestureSpring([{ el: this.panel, draw: shiftY }], { from, to, speed }, () => {
      this.moving = null
      this.panel.dispatchEvent(new Event(ACTIVITY_PANEL.moved))
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private moveTo(at: number): void {
    this.at = at
    this.panel.style.transform = shiftY(at).transform
    this.tell(at)
    this.panel.dispatchEvent(new Event(ACTIVITY_PANEL.moved))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tell(at: number): void {
    this.page.style.setProperty('--low', String(howLow(this.stops, at)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isScrolled(target: EventTarget | null): boolean {
    const body = target instanceof Element ? target.closest('[data-panel-body]') : null
    return !!body && body.scrollTop > 0
  }
}
