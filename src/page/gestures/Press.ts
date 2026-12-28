import { lookOf, pressable, switchOf } from './pressable'

// In a list the finger may be about to scroll: a row waits this long, a button does not.
const ROW_WAIT_MS = 70
// Further than this and it is a scroll or a swipe, not a tap.
const SLOP_PX = 8
// Long enough to be seen, however quick the tap was.
const SEEN_MS = 100
const FADE_MS = 200
// What opens a page stays lit until the page is there, at most this long.
const OPENING_MS = 600

const AT_ONCE =
  '.btn, .iconbtn, .chip, .seg > *, #bar a, .amt > button, .stp > button, .sumkeys > button, .frow-add, .scan-b, .toast button'

interface Pressed {
  el: HTMLElement
  pointer: number
  x: number
  y: number
  timer?: number
  /** 0: not yet */
  shownAt: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The one pressed state of the app: whatever a finger can use answers it, without a line in the screen that has it. A web
// view sets :active 100 ms late, so the touch is read here and the style sheet draws what `data-pressed` says.
export class Press {
  private readonly listening = new AbortController()
  private pressed: Pressed | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor() {
    const { signal } = this.listening
    const early = { signal, capture: true, passive: true }
    document.addEventListener('pointerdown', (e) => this.down(e), early)
    document.addEventListener('pointermove', (e) => this.move(e), early)
    document.addEventListener('pointerup', (e) => this.up(e), early)
    document.addEventListener('pointercancel', () => this.drop(), early)
    // after the screen's own handlers, so a click they stopped (the end of a long press) does nothing here
    document.addEventListener('click', (e) => this.click(e), { signal })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stop(): void {
    this.drop()
    this.listening.abort()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private down(e: PointerEvent): void {
    this.drop()
    if (!e.isPrimary || e.button) return
    const el = pressable(e.target)
    if (!el) return
    const pressed: Pressed = { el, pointer: e.pointerId, x: e.clientX, y: e.clientY, shownAt: 0 }
    this.pressed = pressed
    if (e.pointerType === 'mouse' || el.matches(AT_ONCE)) show(pressed)
    else pressed.timer = window.setTimeout(() => show(pressed), ROW_WAIT_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private move(e: PointerEvent): void {
    const { pressed } = this
    if (pressed?.pointer !== e.pointerId) return
    if (Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > SLOP_PX) this.drop()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private up(e: PointerEvent): void {
    const { pressed } = this
    if (pressed?.pointer !== e.pointerId) return
    this.pressed = null
    show(pressed)
    const { el, shownAt } = pressed
    const left = Math.max(0, SEEN_MS - (performance.now() - shownAt))
    setTimeout(() => el.dataset.opening === undefined && fade(el), left)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private drop(): void {
    const { pressed } = this
    this.pressed = null
    if (!pressed) return
    clearTimeout(pressed.timer)
    if (pressed.shownAt) fade(pressed.el)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private click({ target }: MouseEvent): void {
    if (!(target instanceof Element)) return
    const toggle = switchOf(target)?.toggle
    if (toggle && !toggle.contains(target)) return toggle.click()
    const link = target.closest<HTMLAnchorElement>('a[href]')
    const opens = link?.origin === location.origin && link.pathname !== location.pathname
    if (link?.dataset.pressed && opens) stayLit(link)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function show(pressed: Pressed): void {
  clearTimeout(pressed.timer)
  if (pressed.shownAt) return
  pressed.shownAt = performance.now()
  pressed.el.dataset.pressed = lookOf(pressed.el)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fade(el: HTMLElement): void {
  el.dataset.pressed = 'out'
  setTimeout(() => el.dataset.pressed === 'out' && delete el.dataset.pressed, FADE_MS)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stayLit(link: HTMLAnchorElement): void {
  const from = location.pathname
  const since = performance.now()
  link.dataset.opening = ''
  const look = (): void => {
    if (location.pathname === from && performance.now() - since < OPENING_MS) return void requestAnimationFrame(look)
    delete link.dataset.opening
    fade(link)
  }
  look()
}
