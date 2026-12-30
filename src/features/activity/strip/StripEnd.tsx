import { type KeyboardEvent, type PointerEvent, type ReactElement, useRef } from 'react'
import type { Side } from '@/features/activity/tiles/tiles'
import { capturePointer } from '@/page/gestures/pointer'

const KEY = 6

const STILL = 4

interface StripEndProps {
  side: Side
  x: number
  label: string
  onPull: (x: number) => void
  onDone: () => void
  onTap: (x: number) => void
}

export function StripEnd({ side, x, label, onPull, onDone, onTap }: StripEndProps): ReactElement {
  const held = useRef<{ finger: number; x: number; isPulled: boolean } | null>(null)

  function begin(event: PointerEvent<HTMLElement>): void {
    if (!event.isPrimary) return
    capturePointer(event.currentTarget, event.pointerId)
    held.current = { finger: event.clientX, x, isPulled: false }
  }
  function move(event: PointerEvent<HTMLElement>): void {
    if (!held.current) return
    const by = event.clientX - held.current.finger
    held.current.isPulled ||= Math.abs(by) >= STILL
    if (held.current.isPulled) onPull(held.current.x + by)
  }
  function end(event: PointerEvent<HTMLElement>): void {
    const { isPulled = true } = held.current ?? {}
    if (held.current && isPulled) onDone()
    held.current = null
    const { left, width } = event.currentTarget.getBoundingClientRect()
    if (!isPulled && event.type === 'pointerup') onTap(x + event.clientX - left - width / 2)
  }
  function step(event: KeyboardEvent): void {
    const by = { ArrowRight: KEY, ArrowLeft: -KEY }[event.key]
    if (!by) return
    event.preventDefault()
    onPull(x + by)
  }

  return (
    <span
      className="edit-end"
      data-side={side}
      style={{ left: x }}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={Math.round(x)}
      onKeyDown={step}
      onKeyUp={onDone}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    />
  )
}
