import { GESTURE_SLOP } from '@/frontend/config/gestures/gesture'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import { uiLeaveCopy } from '@/frontend/services/ui/uiLeaveCopy'
import { isThrownAway, shadeAt } from '@/frontend/utils/gestures/gestureSheet'
import { shiftY } from '@/frontend/utils/gestures/gestureShift'
import { GestureFingerSpeed } from './GestureFingerSpeed'
import { type GestureMoving, gestureSpring, type GestureSpringPart } from './gestureSpring'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface GestureSheetFloor {
  lie: (sheet: HTMLElement) => void
  parts: () => GestureSpringPart[]
  move: (at: number) => void
  leave: (sheet: HTMLElement) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Drag {
  x: number
  y: number
  from: number
  isMoving: boolean
  speed: GestureFingerSpeed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class GestureSheetMotion {
  private readonly sheet: HTMLElement
  private readonly scrim: HTMLElement
  private readonly close: () => void
  private moving: GestureMoving | null = null
  private drag: Drag | null = null
  private at = 0
  private scrolled = 0
  private isSwipedAway = false
  private readonly floor: GestureSheetFloor | null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(sheet: HTMLElement, scrim: HTMLElement, close: () => void, floor: GestureSheetFloor | null = null) {
    this.sheet = sheet
    this.scrim = scrim
    this.close = close
    this.floor = floor
    sheet.style.transform = ''
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  rise(isNew: boolean): void {
    this.floor?.lie(this.sheet)
    if (!isNew || reducedMotion()) return this.floor?.move(0)
    const way = { from: this.sheet.offsetHeight, to: 0, speed: 0, kind: 'slow' } as const
    this.moving = gestureSpring([{ el: this.sheet, draw: shiftY }, ...(this.floor?.parts() ?? [])], way, () => {
      this.sheet.style.transform = ''
      this.floor?.move(0)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  followFinger(): () => void {
    const { sheet, start, move, end, scroll } = this
    const listening = new AbortController()
    const { signal } = listening
    sheet.addEventListener('scroll', scroll, { passive: true, signal })
    sheet.addEventListener('touchstart', start, { passive: true, signal })
    sheet.addEventListener('touchmove', move, { passive: false, signal })
    sheet.addEventListener('touchend', end, { signal })
    sheet.addEventListener('touchcancel', end, { signal })
    return () => listening.abort()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  leave(): void {
    this.moving?.stop()
    this.moving = null
    this.floor?.leave(this.sheet)
    if (this.isSwipedAway || reducedMotion()) return
    uiLeaveCopy(this.scrim, 300)
    const copy = uiLeaveCopy(this.sheet, 300)
    if (copy) copy.scrollTop = this.scrolled
  }

  private readonly scroll = (): void => {
    this.scrolled = this.sheet.scrollTop
  }

  private readonly start = ({ touches, target }: TouchEvent): void => {
    const touch = touches[0]
    if (!touch || touches.length !== 1) return
    this.at = this.moving?.stop() ?? this.at
    this.moving = null
    this.drag = null
    if (this.at <= 0 && this.isBusy(target)) return
    this.drag = { x: touch.clientX, y: touch.clientY, from: this.at, isMoving: false, speed: new GestureFingerSpeed() }
    this.drag.speed.add(touch.clientY)
  }

  private readonly move = (event: TouchEvent): void => {
    const touch = event.touches[0]
    if (!this.drag || !touch) return
    this.drag.speed.add(touch.clientY)
    this.drag = this.dragged(this.drag, touch, event.target)
    if (!this.drag?.isMoving) return
    event.preventDefault()
    this.moveTo(Math.max(0, this.drag.from + touch.clientY - this.drag.y))
  }

  private readonly end = (): void => {
    const speed = this.drag?.isMoving ? this.drag.speed.read() : 0
    const isThrown = this.drag?.isMoving && isThrownAway(this.at, speed, this.sheet.offsetHeight)
    this.drag = null
    if (isThrown) this.goTo(this.sheet.offsetHeight + 8, speed, this.closeSwiped)
    else if (this.at > 0) this.goTo(0, speed)
  }

  private readonly closeSwiped = (): void => {
    this.isSwipedAway = true
    this.close()
    window.setTimeout(() => {
      if (!this.sheet.isConnected) return
      this.isSwipedAway = false
      this.goTo(0, 0)
    }, 80)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isBusy(target: EventTarget | null): boolean {
    if (!(target instanceof Element) || target.closest('[data-sheet-head]')) return false
    if (this.sheet.querySelector('[data-ruler], input[type=range]')) return true
    for (let part: Element | null = target; part && this.sheet.contains(part); part = part.parentElement) {
      if (part.scrollTop > 0) return true
    }
    return false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private dragged(drag: Drag, { clientX, clientY }: Touch, target: EventTarget | null): Drag | null {
    if (drag.isMoving) return drag
    const { sheetPx: slop } = GESTURE_SLOP
    const by = clientY - drag.y
    const aside = Math.abs(clientX - drag.x)
    if (aside > slop && aside > Math.abs(by)) return null
    const isUp = by < -slop
    if (by < slop && !(drag.from > 0 && isUp)) return isUp ? null : drag
    if (!drag.from && this.isBusy(target)) return null
    this.scrim.style.animation = 'none'
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    return { ...drag, isMoving: true, y: drag.y + (by > 0 ? slop : -slop) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private goTo(to: number, speed: number, arrived?: () => void): void {
    const parts = [
      { el: this.sheet, draw: shiftY },
      { el: this.scrim, draw: this.shade },
      ...(this.floor?.parts() ?? []),
    ]
    this.moving = gestureSpring(parts, { from: this.at, to, speed }, () => {
      this.moving = null
      this.moveTo(to)
      arrived?.()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private moveTo(at: number): void {
    this.at = at
    this.sheet.style.transform = at ? shiftY(at).transform : ''
    this.floor?.move(at)
    this.scrim.style.opacity = this.shade(at).opacity
  }

  private readonly shade = (at: number): { opacity: string } => ({
    opacity: String(shadeAt(at, this.sheet.offsetHeight)),
  })
}
