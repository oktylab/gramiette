import { type HTMLAttributes, type MouseEvent, type PointerEvent, useEffect, useState } from 'react'
import { haptic } from '@/page/native/haptics'

const HOLD_MS = 400
const MOVED_PX = 8

type Handlers = Pick<
  HTMLAttributes<HTMLElement>,
  | 'onPointerDown'
  | 'onPointerMove'
  | 'onPointerUp'
  | 'onPointerCancel'
  | 'onPointerLeave'
  | 'onContextMenu'
  | 'onClickCapture'
>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class Hold {
  private timer: ReturnType<typeof setTimeout> | undefined
  private x = 0
  private y = 0
  private isHeld = false

  readonly stop = (): void => clearTimeout(this.timer)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  start({ clientX, clientY }: PointerEvent, run: () => void): void {
    this.stop()
    this.x = clientX
    this.y = clientY
    this.isHeld = false
    this.timer = setTimeout(() => {
      this.isHeld = true
      haptic('held')
      run()
    }, HOLD_MS)
  }

  readonly move = ({ clientX, clientY }: PointerEvent): void => {
    if (Math.hypot(clientX - this.x, clientY - this.y) > MOVED_PX) this.stop()
  }

  readonly click = (e: MouseEvent): void => {
    if (!this.isHeld) return
    this.isHeld = false
    e.preventDefault()
    e.stopPropagation()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Holding a row for a moment does something else than tapping it. The handlers go on the element that has the onClick:
// the click after a hold is swallowed.
export function useHold(run?: () => void): Handlers {
  const [hold] = useState(() => new Hold())
  useEffect(() => hold.stop, [hold])
  if (!run) return {}
  return {
    onPointerDown: (e) => {
      if (e.button === 0) hold.start(e, run)
    },
    onPointerMove: hold.move,
    onPointerUp: hold.stop,
    onPointerCancel: hold.stop,
    onPointerLeave: hold.stop,
    // Android opens its own menu on a long press
    onContextMenu: (e) => e.preventDefault(),
    onClickCapture: hold.click,
  }
}
