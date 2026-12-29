'use client'
import type { ReactElement } from 'react'
import { haptic } from '@/page/native/haptics'
import { NumberField } from './NumberField'
import { nextStep } from './nextStep'
import { StepButtons } from './StepButtons'

const PACE = { firstMs: 400, nextMs: 90, hurriesFrom: 16 }
const STEPS_PER_TICK = 3

interface AmountStepperProps {
  value: number | null
  onChange: (value: number | null) => void
  step: number
  max?: number
  unit?: string
  ariaLabel: string
}

export function AmountStepper({ value, onChange, step, max, unit, ariaLabel }: AmountStepperProps): ReactElement {
  return (
    <StepButtons
      className="amt"
      name={ariaLabel}
      pace={PACE}
      onStep={(direction, count) => {
        onChange(nextStep(value ?? 0, step, direction, max))
        if (count && count % STEPS_PER_TICK === 0) haptic('step')
      }}
    >
      <NumberField look="large" takesSums {...{ value, onChange, max, unit }} label={ariaLabel} />
    </StepButtons>
  )
}
