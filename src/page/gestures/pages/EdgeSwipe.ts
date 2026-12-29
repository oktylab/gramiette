import { reducedMotion } from '@/page/app/look/LessMotion'
import { detectPlatform } from '@/page/app/start/platform'
import { isNativeApp } from '@/page/native/native'
import { goesBack, isBackSwipe, startsAtEdge, swipesBack, towardBack } from './backSwipe'
import { FingerSpeed } from '@/page/gestures/FingerSpeed'
import { SHOWN_PAGE } from './pageCopy'
import { SlidingPages } from './SlidingPages'
import { followSystemBack, type HeldBack } from './systemBack'

// Held to the end, Android's own gesture has moved the page this much of the width; the rest follows on release.
const HELD = 0.4

export interface Pages {
  /** the page a step back from here lands on (`otherwise`: the button's own parent) */
  backPath: (otherwise: string | null) => string | null
  /** a hidden copy of that page, laid under the current one; null when none is kept */
  preview: (path: string) => HTMLElement | null
  /** arrived: the copy covers the screen until the real page is there */
  land: (copy: HTMLElement | null, path: string | null) => void
}

interface Swipe {
  /** the page's own back button: clicked in the end */
  button: HTMLElement
  path: string | null
  sliding: SlidingPages
}

interface Held extends Swipe {
  pointer: number
  x: number
  y: number
  speed: FingerSpeed
  isGoing: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Swipe from the left edge to go back. It does what the back button of the screen does, by clicking it: no button, no
// swipe, so it never leaves the app.
export class EdgeSwipe {
  private readonly pages: Pages
  private readonly listening = new AbortController()
  private readonly offSystem: () => void
  private held: Held | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(pages: Pages) {
    this.pages = pages
    if (hasEdgeSwipe()) this.listen()
    this.offSystem = followSystemBack(() => this.holdForSystem())
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stop(): void {
    this.offSystem()
    this.listening.abort()
    this.held?.sliding.putBack()
    this.held = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private listen(): void {
    const { signal } = this.listening
    // before anything under the edge (a row, the day) takes the touch for a swipe of its own
    const early = { signal, capture: true }
    window.addEventListener('pointerdown', (e) => this.down(e), early)
    window.addEventListener('pointermove', (e) => this.move(e), early)
    window.addEventListener('pointerup', (e) => this.up(e), early)
    window.addEventListener('pointercancel', (e) => this.up(e), early)
    window.addEventListener('click', (e) => this.click(e), early)
    // pointer events alone do not stop a scroll, and a scroll that starts in the slop cancels the pointer
    const keepStill = (e: TouchEvent): void => {
      if (this.held && e.cancelable) e.preventDefault()
    }
    document.addEventListener('touchmove', keepStill, { signal, passive: false })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private down(e: PointerEvent): void {
    if (this.held || e.pointerType === 'mouse') return
    if (!startsAtEdge(e.clientX, window.innerWidth, document.documentElement.dir === 'rtl')) return
    const swipe = this.begin()
    if (!swipe) return
    e.stopPropagation()
    const { pointerId: pointer, clientX: x, clientY: y } = e
    this.held = { ...swipe, pointer, x, y, speed: new FingerSpeed(), isGoing: false }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private move(e: PointerEvent): void {
    const { held } = this
    if (held?.pointer !== e.pointerId) return
    e.stopPropagation()
    const dx = towardBack(held.x, e.clientX, held.sliding.isRtl)
    held.speed.add(dx, e.timeStamp)
    if (!held.isGoing) {
      const isGoing = isBackSwipe(dx, e.clientY - held.y)
      if (isGoing === null) return
      if (!isGoing) {
        this.held = null
        return held.sliding.putBack()
      }
      held.isGoing = true
      held.sliding.uncover(shownPage())
    }
    held.sliding.paint(dx)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private up(e: PointerEvent): void {
    const { held } = this
    if (held?.pointer !== e.pointerId) return
    e.stopPropagation()
    this.held = null
    if (!held.isGoing) return held.sliding.putBack()
    const dx = towardBack(held.x, e.clientX, held.sliding.isRtl)
    held.speed.add(dx, e.timeStamp)
    const speed = held.speed.read(e.timeStamp)
    const out = e.type !== 'pointercancel' && goesBack(dx, held.sliding.width, speed)
    this.settle(held, dx, { out, speed })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The click a touch would end with must not land on whatever slid under the finger.
  private click(e: MouseEvent): void {
    if (!this.held?.isGoing) return
    e.preventDefault()
    e.stopPropagation()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Android took the finger, and only says how far it is.
  private holdForSystem(): HeldBack | null {
    const swipe = this.held ? null : this.begin()
    if (!swipe) return null
    const { sliding } = swipe
    let dx = 0
    sliding.uncover(shownPage())
    return {
      move: (progress) => {
        dx = progress * sliding.width * HELD
        sliding.paint(dx)
      },
      end: (out) => this.settle(swipe, dx, { out, speed: 0 }),
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The copy goes in at once, hidden, so that it is there by the time the finger has moved far enough.
  private begin(): Swipe | null {
    const button = backButton()
    if (!button) return null
    const path = this.pages.backPath(button.getAttribute('data-back') || null)
    const copy = path && !reducedMotion() ? this.pages.preview(path) : null
    return { button, path, sliding: new SlidingPages(copy) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private settle({ button, path, sliding }: Swipe, dx: number, way: { out: boolean; speed: number }): void {
    sliding.slide(dx, way, () => {
      if (!way.out) return sliding.putBack()
      sliding.leaveOut()
      this.pages.land(sliding.copy, path)
      button.click()
    })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function hasEdgeSwipe(): boolean {
  const onHomeScreen = 'standalone' in navigator && navigator.standalone === true
  const isApp = isNativeApp() || onHomeScreen || window.matchMedia('(display-mode: standalone)').matches
  return swipesBack(detectPlatform(navigator), isApp)
}

const shownPage = (): HTMLElement | null => document.querySelector(SHOWN_PAGE)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Not behind an open sheet, and not while the button is off.
function backButton(): HTMLElement | null {
  if (document.querySelector('.sheet[role=dialog]')) return null
  const button = document.querySelector<HTMLElement>(`${SHOWN_PAGE} [data-back]`)
  return button?.matches(':disabled') ? null : button
}
