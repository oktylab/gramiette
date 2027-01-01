import { type PointerEvent, useRef } from 'react'
import { GESTURE_SLOP } from '@/frontend/config/gestures/gesture'
import { GestureDrag } from '@/frontend/services/gestures/GestureDrag'
import { gestureAxis } from '@/frontend/utils/gestures/gestureAxis'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Handler = (event: PointerEvent<HTMLElement>) => void

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiDrag {
  onPointerDown: Handler
  onPointerMove: Handler
  onPointerUp: Handler
  onPointerCancel: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiDragEnds {
  held?: (() => void) | undefined
  done?: (() => void) | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiDrag(read: Handler, { held: hold, done }: UiDragEnds = {}): UiDrag {
  const held = useRef<GestureDrag | null>(null)

  function begin(drag: GestureDrag, event: PointerEvent<HTMLElement>): void {
    drag.go(event.currentTarget)
    hold?.()
    read(event)
  }

  return {
    onPointerDown: (event) => {
      if (!event.isPrimary) return
      held.current = new GestureDrag(event)
      if (event.pointerType === 'mouse') begin(held.current, event)
    },
    onPointerMove: (event) => {
      const drag = held.current
      if (!drag || !event.isPrimary) return
      if (drag.isGoing) return read(event)
      const axis = gestureAxis(drag.way(event), GESTURE_SLOP.alongPx)
      if (axis === 'x') begin(drag, event)
      else if (axis) held.current = null
    },
    onPointerUp: (event) => {
      if (held.current?.isGoing) done?.()
      else if (held.current) read(event)
      held.current = null
    },
    onPointerCancel: () => {
      if (held.current?.isGoing) done?.()
      held.current = null
    },
  }
}
