import type { PointerEvent } from 'react'
import { reducedMotion } from '@/page/app/look/reducedMotion'
import { FingerSpeed } from '@/page/gestures/FingerSpeed'
import { capturePointer } from '@/page/gestures/pointer'
import { haptic } from '@/page/native/device'
import { lineDirection } from './lineDirection'
import { openRow } from './OpenRow'
import {
  armedFor,
  axisOf,
  commitFor,
  inEdgeZone,
  REVEAL_PX,
  shapeOffset,
  type Side,
  sideOf,
  type Sides,
} from './rowSwipe'
import { RowView } from './RowView'

const STILL_THERE_MS = 400

export interface RowActions {
  can: Sides
  keeps?: boolean
  onCommit: (side: Side) => void
}

interface Drag {
  pointer: number
  x: number
  y: number
  from: number
  isSideways: boolean
  width: number
  speed: FingerSpeed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SwipedRow {
  private readonly onOpen: (side: Side | null) => void
  private actions: RowActions = { can: { delete: false, copy: false }, onCommit: () => undefined }
  private view: RowView | null = null
  private drag: Drag | null = null
  private rest = 0
  private isLeaving = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(onOpen: (side: Side | null) => void) {
    this.onOpen = onOpen
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  use(actions: RowActions): void {
    this.actions = actions
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  attach(outer: HTMLElement, front: HTMLElement): () => void {
    const view = new RowView(outer, front)
    const keepStill = (e: TouchEvent): void => {
      if (this.drag?.isSideways && e.cancelable) e.preventDefault()
    }
    this.view = view
    openRow.listen()
    outer.addEventListener('touchmove', keepStill, { passive: false })
    return () => {
      outer.removeEventListener('touchmove', keepStill)
      view.unfold()
      openRow.forget(outer)
    }
  }

  readonly down = (e: PointerEvent): void => {
    const { view } = this
    if (!view || this.isLeaving || this.drag) return
    if (e.pointerType === 'mouse' || inEdgeZone(e.clientX, window.innerWidth)) return
    if (e.target instanceof Element && e.target.closest('.swpane, input, select, textarea')) return
    view.hold()
    const { pointerId: pointer, clientX: x, clientY: y } = e
    this.drag = { pointer, x, y, from: view.at, isSideways: false, width: 1, speed: new FingerSpeed() }
  }

  readonly move = (e: PointerEvent): void => {
    const { drag, view } = this
    if (!view || drag?.pointer !== e.pointerId) return
    if (!drag.isSideways) {
      const axis = axisOf(e.clientX - drag.x, e.clientY - drag.y)
      if (!axis) return
      if (axis === 'y') return this.letGo(view)
      claim(drag, view)
    }
    this.follow(view, drag, e)
  }

  readonly up = (e: PointerEvent): void => {
    const { drag, view } = this
    if (!view || drag?.pointer !== e.pointerId) return
    if (!drag.isSideways) return this.letGo(view)
    view.outer.classList.remove('dragging')
    const isCancelled = e.type === 'pointercancel'
    if (!isCancelled) this.follow(view, drag, e)
    this.drag = null
    const speed = isCancelled ? 0 : drag.speed.read(e.timeStamp)
    const what = commitFor(view.at, drag.width, speed, this.actions.can)
    if (what === 'open') this.open(view, sideOf(view.at), speed)
    else if (what === 'close') this.close(view, speed)
    else this.act(what, speed)
  }

  readonly act = (side: Side, speed = 0): void => {
    const { view } = this
    const { keeps, onCommit } = this.actions
    if (!view) return
    haptic()
    if (side === 'copy' || keeps) {
      this.close(view, speed)
      return onCommit(side)
    }
    openRow.forget(view.outer)
    this.onOpen(null)
    if (reducedMotion()) {
      view.paint(0)
      return onCommit(side)
    }
    this.isLeaving = true
    this.glide(view, -view.outer.clientWidth, speed, () =>
      view.fold((isStill) => {
        this.actions.onCommit(side)
        setTimeout(() => isStill() && this.reset(), STILL_THERE_MS)
      }),
    )
  }

  readonly reset = (): void => {
    const { view } = this
    if (!view) return
    view.unfold()
    this.isLeaving = false
    openRow.forget(view.outer)
    this.rest = 0
    this.onOpen(null)
    if (view.isMoving && view.at === 0) return
    view.hold()
    this.drag = null
    view.outer.classList.remove('dragging')
    view.paint(0)
    view.arm(0, this.actions.can)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private follow(view: RowView, { x, from, width, speed }: Drag, e: PointerEvent): void {
    const { can } = this.actions
    const gone = (e.clientX - x) * lineDirection()
    speed.add(gone, e.timeStamp)
    const before = armedFor(view.at, width, can)
    view.paint(shapeOffset(from + gone, width, can))
    const armed = view.arm(view.at, can)
    if (armed !== before) haptic(armed ? 'passed' : 'unpassed')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private letGo(view: RowView): void {
    this.drag = null
    if (view.at !== this.rest) this.glide(view, this.rest)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private open(view: RowView, side: Side, speed: number): void {
    const close = (): void => this.close(view)
    openRow.set({ el: view.outer, close, isDragged: () => this.drag?.isSideways ?? false })
    this.rest = side === 'delete' ? -REVEAL_PX : REVEAL_PX
    this.glide(view, this.rest, speed)
    this.onOpen(side)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private close(view: RowView, speed = 0): void {
    openRow.forget(view.outer)
    this.rest = 0
    this.onOpen(null)
    this.glide(view, 0, speed)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private glide(view: RowView, to: number, speed = 0, arrived?: () => void): void {
    view.arm(to, this.actions.can)
    view.glide(to, speed, arrived)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function claim(drag: Drag, { outer, width }: RowView): void {
  drag.isSideways = true
  drag.width = width
  capturePointer(outer, drag.pointer)
  openRow.swallowNextClick()
  openRow.closeOther(outer)
  outer.classList.add('dragging')
}
