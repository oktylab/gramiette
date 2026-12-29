import { capturePointer } from './capturePointer'
import { FingerSpeed } from './FingerSpeed'
import { type Moving, spring } from './spring'

const SLOP_PX = 8
// px a second: let go faster than this, and it goes
const FLICK = 400
// pulled further than this, it goes as well
const FAR_PX = { x: 96, y: 36 }
// Up is where nothing is: it gives a little and comes back.
const RESISTANCE = 0.2

type Axis = 'x' | 'y'

interface Drag {
  pointer: number
  x: number
  y: number
  /** null until the finger has chosen */
  axis: Axis | null
  speed: FingerSpeed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What just happened, thrown off the screen by a finger: left, right or down.
export class ThrownToast {
  private readonly el: HTMLElement
  private readonly gone: () => void
  private readonly listening = new AbortController()
  private drag: Drag | null = null
  private moving: Moving | null = null
  private axis: Axis = 'y'
  private at = 0
  private wasDragged = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(el: HTMLElement, gone: () => void) {
    this.el = el
    this.gone = gone
    const { signal } = this.listening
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
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private down({ pointerId: pointer, clientX: x, clientY: y, button }: PointerEvent): void {
    if (button !== 0 || this.drag || 'thrown' in this.el.dataset) return
    this.wasDragged = false
    this.drag = { pointer, x, y, axis: null, speed: new FingerSpeed() }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private move(e: PointerEvent): void {
    const { drag } = this
    if (drag?.pointer !== e.pointerId) return
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y]
    if (!drag.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP_PX) return
      this.claim(drag, Math.abs(dx) > Math.abs(dy) ? 'x' : 'y')
    }
    const by = drag.axis === 'x' ? dx : dy
    drag.speed.add(by, e.timeStamp)
    this.put(drag.axis === 'y' && by < 0 ? by * RESISTANCE : by)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private up(e: PointerEvent): void {
    const { drag } = this
    if (drag?.pointer !== e.pointerId) return
    this.drag = null
    if (!drag.axis) return
    const speed = e.type === 'pointercancel' ? 0 : drag.speed.read(e.timeStamp)
    const side = this.sideFor(speed)
    if (side) this.leave(side, speed)
    else this.goTo(0, speed)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A finger that dragged it did not mean the button under it.
  private click(e: MouseEvent): void {
    if (!this.wasDragged) return
    e.preventDefault()
    e.stopPropagation()
    this.wasDragged = false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private claim(drag: Drag, axis: Axis): void {
    this.moving?.stop()
    this.moving = null
    drag.axis = this.axis = axis
    this.wasDragged = true
    // it may still be on its way in
    this.el.style.animation = 'none'
    capturePointer(this.el, drag.pointer)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Where it goes when the finger lets go: 0 is back to its place, and a flick back the other way is that too.
  private sideFor(speed: number): -1 | 0 | 1 {
    const side = this.at < 0 ? -1 : 1
    const outward = speed * side
    if (!this.at || outward < -FLICK || (this.axis === 'y' && side < 0)) return 0
    return outward > FLICK || Math.abs(this.at) > FAR_PX[this.axis] ? side : 0
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private leave(side: -1 | 1, speed: number): void {
    const { top, left, right } = this.el.getBoundingClientRect()
    const aside = side > 0 ? window.innerWidth - left : -right
    this.el.dataset.thrown = ''
    this.goTo(this.at + (this.axis === 'x' ? aside : window.innerHeight - top), speed, this.gone)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private goTo(to: number, speed: number, arrived?: () => void): void {
    const from = this.at
    this.at = to
    this.moving = spring([{ el: this.el, draw: this.draw }], { from, to, speed, kind: 'fast' }, () => {
      this.moving = null
      arrived?.()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private put(at: number): void {
    this.at = at
    Object.assign(this.el.style, this.draw(at))
  }

  private readonly draw = (at: number): { transform: string } => ({
    transform: this.axis === 'x' ? `translateX(${at}px)` : `translateY(${at}px)`,
  })
}
