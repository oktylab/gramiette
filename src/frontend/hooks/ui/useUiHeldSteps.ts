import { type PointerEvent, useEffect, useRef } from 'react'
import { GestureHeldPress, type GesturePace } from '@/frontend/services/gestures/GestureHeldPress'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type UiDirection = 1 | -1

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface StepButton {
  onPointerDown: (event: PointerEvent) => void
  onPointerUp: () => void
  onPointerCancel: () => void
  onPointerLeave: () => void
  onClick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiHeldSteps(
  step: (direction: UiDirection, count: number) => void,
  pace: GesturePace,
): (direction: UiDirection) => StepButton {
  const latest = useRef(step)
  const press = useRef<GestureHeldPress>(null)
  const stop = (): void => press.current?.stop()
  useEffect(() => {
    latest.current = step
  })
  useEffect(() => () => press.current?.stop(), [])
  return (direction) => ({
    onPointerDown: ({ button }) => {
      if (button) return
      press.current ??= new GestureHeldPress(pace)
      press.current.start((count) => latest.current(direction, count))
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
    onClick: () => {
      if (!press.current?.takeHeld()) latest.current(direction, 0)
    },
  })
}
