import { type KeyboardEvent, type PointerEvent, type ReactElement, type RefObject, useRef } from 'react'
import { clamp } from '@/domain/numbers'
import { capturePointer } from '@/page/gestures/capturePointer'
import { KEY_SHARE } from './PartStrip.const'

interface StripEndProps {
  strip: RefObject<HTMLDivElement | null>
  /** where on the strip it stands, from 0 to 1 */
  share: number
  side: 'from' | 'to'
  label: string
  onPull: (share: number) => void
  onHold: (isHeld: boolean) => void
}

// One end of a stretch, pulled with a finger or moved with the arrow keys.
export function StripEnd({ strip, share, side, label, onPull, onHold }: StripEndProps): ReactElement {
  // how far beside the line the finger took it
  const beside = useRef<number | null>(null)

  function begin(event: PointerEvent<HTMLElement>): void {
    if (!event.isPrimary || !strip.current) return
    capturePointer(event.currentTarget, event.pointerId)
    const { left, width } = strip.current.getBoundingClientRect()
    beside.current = event.clientX - (left + share * width)
    onHold(true)
  }
  function move(event: PointerEvent<HTMLElement>): void {
    if (beside.current === null || !strip.current) return
    const { left, width } = strip.current.getBoundingClientRect()
    onPull(clamp((event.clientX - beside.current - left) / width, 0, 1))
  }
  function end(): void {
    beside.current = null
    onHold(false)
  }
  function step(event: KeyboardEvent): void {
    const by = { ArrowRight: KEY_SHARE, ArrowLeft: -KEY_SHARE }[event.key]
    if (!by) return
    event.preventDefault()
    onPull(clamp(share + by, 0, 1))
  }

  return (
    <span
      className="part-end"
      data-side={side}
      style={{ left: `${share * 100}%` }}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)}
      onKeyDown={step}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    />
  )
}
