import { capturePointer } from './capturePointer'
import { FingerSpeed } from './FingerSpeed'
import { SLOP_PX, turnOf } from './pages/pageTurn'
import { type Moving, spring } from './spring'

// The space between two neighbours: the page's own margin, so the next one starts at the screen's edge.
const GAP = 20
// Toward a side where nothing is, it goes at a quarter of the pace.
const RESISTANCE = 0.25

export interface Turns {
  onPrev: () => void
  onNext: () => void
  canNext?: boolean
  /** the element draws its neighbours itself, one GAP to each side, in every `.day-pages` in it; else a copy of what was
      there leaves */
  beside?: {
    /** names what is in the middle, in the order they lie: when it changes, the middle comes from the side it was on */
    shown: string
    onRest: () => void
  }
}

interface Drag {
  pointer: number
  x: number
  y: number
  from: number
  isSideways: boolean
  speed: FingerSpeed
}

const draw = (at: number): { transform: string } => ({ transform: `translateX(${at}px)` })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Sideways between neighbours (days, weeks, months). The one on screen follows the finger and leaves at its speed, with
// the next one right beside it. It can be caught on the way. Up and down stays the page's own scroll.
export class SideSwipe {
  turns: Turns

  private readonly el: HTMLElement
  private readonly listening = new AbortController()
  private drag: Drag | null = null
  private at = 0
  private moving: Moving | null = null
  private left: HTMLElement | null = null
  private wasDragged = false
  // on its way to a neighbour that is not the middle yet
  private turning: -1 | 0 | 1 = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(el: HTMLElement, turns: Turns) {
    this.el = el
    this.turns = turns
    const { signal } = this.listening
    el.style.touchAction = 'pan-y'
    el.addEventListener('pointerdown', (e) => this.down(e), { signal })
    el.addEventListener('pointermove', (e) => this.move(e), { signal })
    el.addEventListener('pointerup', (e) => this.up(e), { signal })
    el.addEventListener('pointercancel', (e) => this.up(e), { signal })
    el.addEventListener('click', (e) => this.click(e), { signal, capture: true })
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
  // Another one is the middle now: it goes on from where it was, or comes in from its side.
  swapped(from: -1 | 1): void {
    const speed = this.moving?.speed() ?? 0
    this.drag = null
    this.put((this.moving?.stop() ?? this.at) + from * this.step)
    this.turning = 0
    this.goHome(speed)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private get step(): number {
    return this.el.offsetWidth + GAP
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What moves: all of it, or only the pages in it, and the rest stays.
  private parts(): { el: HTMLElement; draw: typeof draw }[] {
    const pages = this.turns.beside ? [...this.el.querySelectorAll<HTMLElement>('.day-pages')] : [this.el]
    return pages.map((el) => ({ el, draw }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private down(e: PointerEvent): void {
    if (e.button !== 0 || this.drag) return
    this.wasDragged = false
    if (e.target instanceof Element && e.target.closest('input, select, textarea, .swrow, [data-noswipe]')) return
    if (this.turning) return
    if (this.moving) {
      this.at = this.moving.stop()
      this.moving = null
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
      if (Math.abs(dx) < SLOP_PX && Math.abs(dy) < SLOP_PX) return
      if (Math.abs(dy) > Math.abs(dx)) {
        this.drag = null
        return this.goHome(0)
      }
      drag.isSideways = this.wasDragged = true
      capturePointer(this.el, drag.pointer)
    }
    drag.speed.add(e.clientX, e.timeStamp)
    const at = drag.from + dx
    this.put(at < 0 && this.turns.canNext === false ? at * RESISTANCE : at)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private up(e: PointerEvent): void {
    const { drag } = this
    if (drag?.pointer !== e.pointerId) return
    this.drag = null
    if (!drag.isSideways || e.type === 'pointercancel') return this.goHome(0)
    const speed = drag.speed.read(e.timeStamp)
    const to = turnOf(this.at, this.el.offsetWidth, speed, this.turns.canNext)
    if (to && this.turns.beside) this.goTo(to, speed)
    else {
      if (to) this.replace(to)
      this.goHome(speed)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private click(e: MouseEvent): void {
    if (!this.wasDragged) return
    e.preventDefault()
    e.stopPropagation()
    this.wasDragged = false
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
    this.leaveBehind(-to * this.step)
    this.put(this.at + to * this.step)
    this.turn(to)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private turn(to: -1 | 1): void {
    if (to === 1) this.turns.onNext()
    else this.turns.onPrev()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A copy of what was on screen, hung beside the new one, so both move as one.
  private leaveBehind(at: number): void {
    const copy = this.el.cloneNode(true)
    if (!(copy instanceof HTMLElement)) return
    if (this.left) copy.lastElementChild?.remove()
    copy.removeAttribute('id')
    copy.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'))
    copy.setAttribute('aria-hidden', 'true')
    copy.inert = true
    copy.style.cssText = `position:absolute;top:0;left:0;width:${this.el.offsetWidth}px;margin:0;transform:translateX(${at}px)`
    this.left?.remove()
    this.left = copy
    this.el.append(copy)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private goHome(speed: number): void {
    const from = this.at
    this.at = 0
    const rested = (): void => {
      this.moving = null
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
