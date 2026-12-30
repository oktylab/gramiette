import type { ReactElement, ReactNode } from 'react'
import type { Pace } from './HeldPress'
import { StepButton } from './StepButton'
import { type Direction, useHeldSteps } from './useHeldSteps'

interface StepButtonsProps {
  className: string
  name?: string | undefined
  onStep: (direction: Direction, count: number) => void
  pace: Pace
  children: ReactNode
}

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
