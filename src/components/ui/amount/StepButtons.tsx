import type { ReactElement, ReactNode } from 'react'
import type { Pace } from './HeldPress'
import { StepButton } from './StepButton'
import { type Direction, useHeldSteps } from './useHeldSteps'

interface StepButtonsProps {
  className: string
  /** what is made more or less */
  name?: string | undefined
  /** `count` is 0 for a tap, and which step it is while the button is held */
  onStep: (direction: Direction, count: number) => void
  pace: Pace
  children: ReactNode
}

// A field between a minus and a plus.
export function StepButtons({ className, name = '', onStep, pace, children }: StepButtonsProps): ReactElement {
  const pressing = useHeldSteps(onStep, pace)
  return (
    <div className={className}>
      <StepButton icon="minus" label={`− ${name}`.trim()} pressing={pressing(-1)} />
      {children}
      <StepButton icon="plus" label={`+ ${name}`.trim()} pressing={pressing(1)} />
    </div>
  )
}
