'use client'
import type { ReactElement } from 'react'
import { haptic } from '@/page/native/haptics'
import { AmountField } from './AmountField'
import { nextStep } from './nextStep'
import { StepButtons } from './StepButtons'

const PACE = { firstMs: 400, nextMs: 90, hurriesFrom: 16 }
const STEPS_PER_TICK = 3

interface AmountStepperProps {
  value: number | null
  onChange: (value: number | null) => void
  step: number
  max?: number
  ariaLabel: string
}

export function AmountStepper({ value, onChange, step, max, ariaLabel }: AmountStepperProps): ReactElement {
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
      <AmountField className="num" value={value} onChange={onChange} ariaLabel={ariaLabel} max={max} placeholder="0" />
    </StepButtons>
  )
}
