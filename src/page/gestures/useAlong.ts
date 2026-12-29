import { type PointerEvent, useRef } from 'react'
import { capturePointer } from './capturePointer'
import { SLOP_PX } from './useAlong.const'

type Handler = (event: PointerEvent<HTMLElement>) => void

interface Along {
  onPointerDown: Handler
  onPointerMove: Handler
  onPointerUp: Handler
  onPointerCancel: () => void
}

interface Held {
  x: number
  y: number
  /** it goes sideways, and what it touches is read */
  isAlong: boolean
}

// A graph is read by a finger that goes along it, or taps it. One that goes up or down only scrolls past.
export function useAlong(read: Handler): Along {
  const held = useRef<Held | null>(null)

  function begin(event: PointerEvent<HTMLElement>): void {
    if (held.current) held.current.isAlong = true
    capturePointer(event.currentTarget, event.pointerId)
    read(event)
  }

  return {
    onPointerDown: (event) => {
      if (!event.isPrimary) return
      held.current = { x: event.clientX, y: event.clientY, isAlong: false }
      if (event.pointerType === 'mouse') begin(event)
    },
    onPointerMove: (event) => {
      const start = held.current
      if (!start || !event.isPrimary) return
      if (start.isAlong) return read(event)
      const [aside, down] = [Math.abs(event.clientX - start.x), Math.abs(event.clientY - start.y)]
      if (Math.max(aside, down) < SLOP_PX) return
      if (aside > down) begin(event)
      else held.current = null
    },
    onPointerUp: (event) => {
      if (held.current && !held.current.isAlong) read(event)
      held.current = null
    },
    onPointerCancel: () => {
      held.current = null
    },
  }
}
