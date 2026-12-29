'use client'
import type { ReactElement } from 'react'
import { clamp, hundredths } from '@/domain/numbers'
import { NumberField } from './NumberField'
import { nextStep } from './nextStep'
import { StepButtons } from './StepButtons'
import type { Direction } from './useHeldSteps'

const PACE = { firstMs: 480, nextMs: 80, hurriesFrom: 15 }

interface StepperProps {
  value: number | null
  onChange: (value: number | null) => void
  step?: number
  /** goes to the next round step: by 50 from 2328 to 2350 */
  isRound?: boolean
  min?: number
  max?: number
  unit?: string
  label?: string
  ariaLabel?: string
}

export function Stepper({
  value,
  onChange,
  step = 1,
  isRound,
  min = 0,
  max = Infinity,
  unit,
  label,
  ariaLabel = label,
}: StepperProps): ReactElement {
  function moveBy(direction: Direction): void {
    const now = value ?? 0
    onChange(clamp(isRound ? nextStep(now, step, direction, max) : hundredths(now + direction * step), min, max))
  }
  const stepper = (
    <StepButtons className="stp" name={ariaLabel} onStep={moveBy} pace={PACE}>
      <NumberField look="step" label={ariaLabel ?? ''} value={value} onChange={onChange} unit={unit} />
    </StepButtons>
  )
  return label ? (
    <div className="stp-w">
      <span className="stp-l">{label}</span>
      {stepper}
    </div>
  ) : (
    stepper
  )
}
