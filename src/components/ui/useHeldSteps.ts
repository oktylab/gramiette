import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { HeldPress, type Pace } from './HeldPress'

export type Direction = 1 | -1

interface StepButton {
  onPointerDown: (event: PointerEvent) => void
  onPointerUp: () => void
  onPointerCancel: () => void
  onPointerLeave: () => void
  onClick: () => void
}

// What a minus and a plus need: one step for a tap, and more of them while it is held. `count` is 0 for a tap.
export function useHeldSteps(
  step: (direction: Direction, count: number) => void,
  pace: Pace,
): (direction: Direction) => StepButton {
  const latest = useRef(step)
  const [press] = useState(() => new HeldPress(pace))
  useEffect(() => {
    latest.current = step
  })
  useEffect(() => press.stop, [press])
  return (direction) => ({
    onPointerDown: ({ button }) => {
      if (!button) press.start((count) => latest.current(direction, count))
    },
    onPointerUp: press.stop,
    onPointerCancel: press.stop,
    onPointerLeave: press.stop,
    onClick: () => {
      if (!press.takeHeld()) latest.current(direction, 0)
    },
  })
}
