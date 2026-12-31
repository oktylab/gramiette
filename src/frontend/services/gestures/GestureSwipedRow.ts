import type { PointerEvent } from 'react'
import { GESTURE_ROW, GESTURE_SLOP } from '@/frontend/config/gestures/gesture'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { gestureAxis } from '@/frontend/utils/gestures/gestureAxis'
import {
  armedFor,
  commitFor,
  inEdgeZone,
  shapeOffset,
  type GestureSide,
  sideOf,
  type GestureSides,
  awayTo,
} from '@/frontend/utils/gestures/gestureRowSwipe'
import { GestureDrag } from './GestureDrag'
import { gestureLineDirection } from './gestureLineDirection'
import { gestureOpenRow } from './GestureOpenRow'
import { GestureRowView } from './GestureRowView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface GestureRowAct {
  run: () => void
  isRemoval?: boolean | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type GestureRowActs = Record<GestureSide, GestureRowAct | undefined>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class GestureSwipedRow {
  private readonly onOpen: (side: GestureSide | null) => void
  private acts: GestureRowActs = { start: undefined, end: undefined }
  private view: GestureRowView | null = null
  private drag: GestureDrag | null = null
  private width = 1
  private rest = 0
  private isLeaving = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(onOpen: (side: GestureSide | null) => void) {
    this.onOpen = onOpen
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  use(acts: GestureRowActs): void {
    this.acts = acts
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  attach(outer: HTMLElement, front: HTMLElement): () => void {
    const view = new GestureRowView(outer, front)
    const keepStill = (e: TouchEvent): void => {
      if (this.drag?.isGoing && e.cancelable) e.preventDefault()
    }
    this.view = view
    gestureOpenRow.listen()
    outer.addEventListener('touchmove', keepStill, { passive: false })
    return () => {
      outer.removeEventListener('touchmove', keepStill)
      view.unfold()
      gestureOpenRow.forget(outer)
    }
  }

  readonly down = (e: PointerEvent): void => {
    const { view } = this
    if (!view || this.isLeaving || this.drag) return
    if (e.pointerType === 'mouse' || inEdgeZone(e.clientX, window.innerWidth)) return
    if (e.target instanceof Element && e.target.closest('[data-pane], input, select, textarea')) return
    view.hold()
    this.drag = new GestureDrag(e, view.at)
  }

  readonly move = (e: PointerEvent): void => {
    const { drag, view } = this
    if (!view || !drag?.isOf(e)) return
    if (!drag.isGoing) {
      const axis = gestureAxis(drag.way(e), GESTURE_SLOP.fingerPx, GESTURE_ROW.sideways)
      if (!axis) return
      if (axis === 'y') return this.letGo(view)
      this.claim(drag, view)
    }
    this.follow(view, drag, e)
  }

  readonly up = (e: PointerEvent): void => {
    const { drag, view } = this
    if (!view || !drag?.isOf(e)) return
    if (!drag.isGoing) return this.letGo(view)
    delete view.outer.dataset.drags
    const isCancelled = e.type === 'pointercancel'
    if (!isCancelled) this.follow(view, drag, e)
    this.drag = null
    const speed = isCancelled ? 0 : drag.speed.read(e.timeStamp)
    const what = commitFor(view.at, this.width, speed, this.can)
    if (what === 'open') this.open(view, sideOf(view.at), speed)
    else if (what === 'close') this.close(view, speed)
    else this.act(what, speed)
  }

  readonly act = (side: GestureSide, speed = 0): void => {
    const { view } = this
    const { run, isRemoval = false } = this.acts[side] ?? {}
    if (!view) return
    phoneHaptics.feel()
    if (!isRemoval) {
      this.close(view, speed)
      return run?.()
    }
    gestureOpenRow.forget(view.outer)
    this.onOpen(null)
    if (reducedMotion()) {
      view.paint(0)
      return run?.()
    }
    this.isLeaving = true
    this.glide(view, awayTo(side, view.outer.clientWidth), speed, () =>
      view.fold((isStill) => {
        this.acts[side]?.run()
        setTimeout(() => isStill() && this.reset(), 400)
      }),
    )
  }

  readonly reset = (): void => {
    const { view } = this
    if (!view) return
    view.unfold()
    this.isLeaving = false
    gestureOpenRow.forget(view.outer)
    this.rest = 0
    this.onOpen(null)
    if (view.isMoving && view.at === 0) return
    view.hold()
    this.drag = null
    delete view.outer.dataset.drags
    view.paint(0)
    view.arm(0, this.can)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private get can(): GestureSides {
    const { start, end } = this.acts
    return { start: !!start, end: !!end }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private claim(drag: GestureDrag, { outer, width }: GestureRowView): void {
    this.width = width
    drag.go(outer)
    gestureOpenRow.swallowNextClick()
    gestureOpenRow.closeOther(outer)
    outer.dataset.drags = ''
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private follow(view: GestureRowView, drag: GestureDrag, e: PointerEvent): void {
    const { can } = this
    const { width } = this
    const gone = drag.way(e).x * gestureLineDirection()
    drag.speed.add(gone, e.timeStamp)
    const before = armedFor(view.at, width, can)
    view.paint(shapeOffset(drag.from + gone, width, can))
    const armed = view.arm(view.at, can)
    if (armed !== before) phoneHaptics.feel(armed ? 'passed' : 'unpassed')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private letGo(view: GestureRowView): void {
    this.drag = null
    if (view.at !== this.rest) this.glide(view, this.rest)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private open(view: GestureRowView, side: GestureSide, speed: number): void {
    const close = (): void => this.close(view)
    gestureOpenRow.set({ el: view.outer, close, isDragged: () => this.drag?.isGoing ?? false })
    this.rest = awayTo(side, GESTURE_ROW.revealPx)
    this.glide(view, this.rest, speed)
    this.onOpen(side)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private close(view: GestureRowView, speed = 0): void {
    gestureOpenRow.forget(view.outer)
    this.rest = 0
    this.onOpen(null)
    this.glide(view, 0, speed)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private glide(view: GestureRowView, to: number, speed = 0, arrived?: () => void): void {
    view.arm(to, this.can)
    view.glide(to, speed, arrived)
  }
}
