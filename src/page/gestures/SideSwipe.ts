import { reducedMotion } from '@/page/app/look/reducedMotion'
import { TURN_SLOP_PX, turnOf } from '@/page/gestures/pages/turnOf'
import { FingerSpeed } from './FingerSpeed'
import { type Dragged, followFinger, swallowClick } from './followFinger'
import { capturePointer, leanOf, sideCopy, type SideDrag } from './pointer'
import { type Moving, spring } from './spring'

const GAP = 40

const SIDE_RESISTANCE = 0.25

const MIDDLE = 0.02

export interface Turns {
  onPrev: () => void
  onNext: () => void
  canPrev?: boolean
  canNext?: boolean
  beside?: {
    shown: string
    onRest: () => void
  }
}

const draw = (at: number): { transform: string } => ({ transform: `translateX(${at}px)` })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SideSwipe {
  turns: Turns

  private readonly el: HTMLElement
  private readonly listening = new AbortController()
  private readonly dragged: Dragged
  private drag: SideDrag | null = null
  private at = 0
  private moving: Moving | null = null
  private left: HTMLElement | null = null
  private turning: -1 | 0 | 1 = 0
  private isComing = false
  private isLeaning = false
  private caught = { at: 0, by: 0 }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(el: HTMLElement, turns: Turns) {
    this.el = el
    this.turns = turns
    const { signal } = this.listening
    el.style.touchAction = 'pan-y'
    followFinger(el, { down: (e) => this.down(e), move: (e) => this.move(e), up: (e) => this.up(e) }, { signal })
    this.dragged = swallowClick(el, signal)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stop(): void {
    this.listening.abort()
    this.moving?.stop()
    this.left?.remove()
    for (const { el } of this.parts()) el.style.transform = ''
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  swapped(from: -1 | 1): void {
    const speed = this.moving?.speed() ?? 0
    this.drag = null
    this.put((this.moving?.stop() ?? this.at) + from * this.step)
    this.turning = 0
    delete this.el.dataset.leans
    this.goHome(speed)
    this.isComing = this.moving !== null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  lean(by: number): void {
    if (this.turning || this.isComing || reducedMotion()) return
    if (Math.abs(by) < MIDDLE) return this.moving ? undefined : this.goHome(0)
    const lean = leanOf(by)
    if (!this.isLeaning) {
      this.caught = { at: (this.moving?.stop() ?? this.at) - lean, by }
      this.moving = null
      this.isLeaning = true
      this.el.dataset.leans = ''
    }
    this.put(lean + this.caught.at * Math.max(0, 1 - 2 * Math.abs(by - this.caught.by)))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private get step(): number {
    return this.el.offsetWidth + GAP
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private parts(): { el: HTMLElement; draw: typeof draw }[] {
    const pages = this.turns.beside ? [...this.el.querySelectorAll<HTMLElement>('.day-pages')] : [this.el]
    return pages.map((el) => ({ el, draw }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private down(e: PointerEvent): void {
    if (e.button !== 0 || this.drag) return
    this.dragged.was = false
    if (e.target instanceof Element && e.target.closest('input, select, textarea, .swrow, [data-noswipe]')) return
    if (this.turning) return
    if (this.moving) {
      this.at = this.moving.stop()
      this.moving = null
      this.isComing = false
    }
    const { pointerId: pointer, clientX: x, clientY: y } = e
    this.drag = { pointer, x, y, from: this.at, isSideways: false, speed: new FingerSpeed() }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private move(e: PointerEvent): void {
    const { drag } = this
    if (drag?.pointer !== e.pointerId) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (!drag.isSideways) {
      if (Math.abs(dx) < TURN_SLOP_PX && Math.abs(dy) < TURN_SLOP_PX) return
      if (Math.abs(dy) > Math.abs(dx)) {
        this.drag = null
        return this.goHome(0)
      }
      drag.isSideways = this.dragged.was = true
      delete this.el.dataset.leans
      capturePointer(this.el, drag.pointer)
    }
    drag.speed.add(e.clientX, e.timeStamp)
    const at = drag.from + dx
    this.put(this.isEnd(at) ? at * SIDE_RESISTANCE : at)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private up(e: PointerEvent): void {
    const { drag } = this
    if (drag?.pointer !== e.pointerId) return
    this.drag = null
    if (!drag.isSideways || e.type === 'pointercancel') return this.goHome(0)
    const speed = drag.speed.read(e.timeStamp)
    const { canPrev = true, canNext } = this.turns
    const wanted = turnOf(this.at, this.el.offsetWidth, speed, canNext)
    const to = wanted === -1 && !canPrev ? 0 : wanted
    if (to && this.turns.beside) this.goTo(to, speed)
    else {
      if (to) this.replace(to)
      this.goHome(speed)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isEnd(at: number): boolean {
    return (at < 0 ? this.turns.canNext : this.turns.canPrev) === false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private goTo(to: -1 | 1, speed: number): void {
    const from = this.at
    this.turning = to
    this.at = -to * this.step
    this.moving = spring(this.parts(), { from, to: this.at, speed }, () => {
      this.moving = null
    })
    this.turn(to)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private replace(to: -1 | 1): void {
    const copy = sideCopy(this.el, -to * this.step)
    if (copy) {
      if (this.left) copy.lastElementChild?.remove()
      this.left?.remove()
      this.left = copy
      this.el.append(copy)
    }
    this.put(this.at + to * this.step)
    this.turn(to)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private turn(to: -1 | 1): void {
    return to === 1 ? this.turns.onNext() : this.turns.onPrev()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private goHome(speed: number): void {
    const from = this.at
    this.at = 0
    this.isLeaning = false
    const rested = (): void => {
      this.moving = null
      this.isComing = false
      delete this.el.dataset.leans
      this.left?.remove()
      this.left = null
      for (const { el } of this.parts()) el.style.transform = ''
      this.turns.beside?.onRest()
    }
    if (from) this.moving = spring(this.parts(), { from, to: 0, speed }, rested)
    else rested()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private put(at: number): void {
    this.at = at
    for (const { el } of this.parts()) Object.assign(el.style, draw(at))
  }
}
