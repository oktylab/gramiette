import { type KeyboardEvent, type PointerEvent, type ReactElement, useRef } from 'react'
import { capturePointer } from '@/frontend/services/gestures/gestureFollowFinger'
import { CHART_SCALE, CHART_SCALE_END_LOOKS } from '@/frontend/config/charts/chartScale'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartScaleEndProps {
  side: keyof typeof CHART_SCALE_END_LOOKS
  x: number
  width: number
  label: string
  onPull: (x: number) => void
  onDone: () => void
  onClick?: (x: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ChartScaleEnd({ side, x, width, label, onPull, onDone, onClick }: ChartScaleEndProps): ReactElement {
  const held = useRef<{ finger: number; x: number; isPulled: boolean } | null>(null)

  function begin(event: PointerEvent<HTMLElement>): void {
    if (!event.isPrimary) return
    capturePointer(event.currentTarget, event.pointerId)
    held.current = { finger: event.clientX, x, isPulled: false }
  }
  function move(event: PointerEvent<HTMLElement>): void {
    if (!held.current) return
    const by = event.clientX - held.current.finger
    held.current.isPulled ||= Math.abs(by) >= CHART_SCALE.endSlopPx
    if (held.current.isPulled) onPull(held.current.x + by)
  }
  function end(event: PointerEvent<HTMLElement>): void {
    const { isPulled = true } = held.current ?? {}
    if (held.current && isPulled) onDone()
    held.current = null
    const { left, width } = event.currentTarget.getBoundingClientRect()
    if (!isPulled && event.type === 'pointerup') onClick?.(x + event.clientX - left - width / 2)
  }
  function step(event: KeyboardEvent): void {
    const by = { ArrowRight: CHART_SCALE.stepPx, ArrowLeft: -CHART_SCALE.stepPx }[event.key]
    if (!by) return
    event.preventDefault()
    onPull(x + by)
  }

  return (
    <span
      className={uiLooks(
        'absolute inset-y-0 z-1 -ml-22 w-44 cursor-ew-resize touch-none transition-[left] duration-med ease-soft',
        'before:absolute before:inset-y-5 before:w-13 before:bg-label after:absolute after:top-1/2 after:h-14 after:w-2 after:-translate-1/2 after:rounded-pill after:bg-layer',
        CHART_SCALE_END_LOOKS[side],
      )}
      style={{ left: x }}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(width)}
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
