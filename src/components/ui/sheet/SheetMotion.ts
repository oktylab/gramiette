import { leaveCopy } from '@/components/ui/message/leaveCopy'
import { reducedMotion } from '@/page/app/look/reducedMotion'
import { FingerSpeed } from '@/page/gestures/FingerSpeed'
import { type Moving, spring } from '@/page/gestures/spring'
import { isBusy, isThrownAway, shadeAt, slide } from './slide'

const SLOP_PX = 6

const BELOW_SCREEN_PX = 8

const LEAVING_MS = 300

const STILL_OPEN_MS = 80

interface Drag {
  x: number
  y: number
  from: number
  isMoving: boolean
  speed: FingerSpeed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SheetMotion {
  private readonly sheet: HTMLElement
  private readonly scrim: HTMLElement
  private readonly close: () => void
  private moving: Moving | null = null
  private drag: Drag | null = null
  private at = 0
  private scrolled = 0
  private isSwipedAway = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(sheet: HTMLElement, scrim: HTMLElement, close: () => void) {
    this.sheet = sheet
    this.scrim = scrim
    this.close = close
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  rise(): void {
    if (reducedMotion()) return
    const way = { from: this.sheet.offsetHeight, to: 0, speed: 0, kind: 'slow' } as const
    this.moving = spring([{ el: this.sheet, draw: slide }], way, () => {
      this.sheet.style.transform = ''
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  followFinger(): () => void {
    const { sheet, start, move, end, scroll } = this
    sheet.addEventListener('scroll', scroll, { passive: true })
    sheet.addEventListener('touchstart', start, { passive: true })
    sheet.addEventListener('touchmove', move, { passive: false })
    sheet.addEventListener('touchend', end)
    sheet.addEventListener('touchcancel', end)
    return () => {
      sheet.removeEventListener('scroll', scroll)
      sheet.removeEventListener('touchstart', start)
      sheet.removeEventListener('touchmove', move)
      sheet.removeEventListener('touchend', end)
      sheet.removeEventListener('touchcancel', end)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  leave(): void {
    this.moving?.stop()
    this.moving = null
    if (this.isSwipedAway || reducedMotion()) return
    leaveCopy(this.scrim, LEAVING_MS)
    const copy = leaveCopy(this.sheet, LEAVING_MS)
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
    if (this.at <= 0 && isBusy(target, this.sheet)) return
    this.drag = { x: touch.clientX, y: touch.clientY, from: this.at, isMoving: false, speed: new FingerSpeed() }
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
    if (isThrown) this.goTo(this.sheet.offsetHeight + BELOW_SCREEN_PX, speed, this.closeSwiped)
    else if (this.at > 0) this.goTo(0, speed)
  }

  private readonly closeSwiped = (): void => {
    this.isSwipedAway = true
    this.close()
    window.setTimeout(() => {
      if (!this.sheet.isConnected) return
      this.isSwipedAway = false
      this.goTo(0, 0)
    }, STILL_OPEN_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private dragged(drag: Drag, { clientX, clientY }: Touch, target: EventTarget | null): Drag | null {
    if (drag.isMoving) return drag
    const by = clientY - drag.y
    const aside = Math.abs(clientX - drag.x)
    if (aside > SLOP_PX && aside > Math.abs(by)) return null
    const isUp = by < -SLOP_PX
    if (by < SLOP_PX && !(drag.from > 0 && isUp)) return isUp ? null : drag
    if (!drag.from && isBusy(target, this.sheet)) return null
    this.scrim.style.animation = 'none'
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    return { ...drag, isMoving: true, y: drag.y + (by > 0 ? SLOP_PX : -SLOP_PX) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private goTo(to: number, speed: number, arrived?: () => void): void {
    const parts = [
      { el: this.sheet, draw: slide },
      { el: this.scrim, draw: this.shade },
    ]
    this.moving = spring(parts, { from: this.at, to, speed }, () => {
      this.moving = null
      this.moveTo(to)
      arrived?.()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private moveTo(at: number): void {
    this.at = at
    this.sheet.style.transform = at ? slide(at).transform : ''
    this.scrim.style.opacity = this.shade(at).opacity
  }

  private readonly shade = (at: number): { opacity: string } => ({
    opacity: String(shadeAt(at, this.sheet.offsetHeight)),
  })
}
