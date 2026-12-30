'use client'
import { type ReactElement, type ReactNode, useState } from 'react'
import { MOST_AMOUNT } from '@/config/amounts'
import { NumberField } from '@/components/ui/field/NumberField'
import { clamp, decimalsIn } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/haptics'
import { nextStep } from './nextStep'
import { Ruler } from './Ruler'
import { StepButtons } from './StepButtons'
import { PACE, STEPS_PER_TICK } from './AmountStepper.const'

interface AmountStepperProps {
  value: number | null
  onChange: (value: number | null) => void
  /** what the minus and the plus add */
  step: number
  /** the lines of the ruler, when they are finer than that: how far apart, and how many to the next number */
  lines?: { step: number; ten: number } | undefined
  min?: number
  max?: number
  unit?: string
  ariaLabel: string
  /** between the number and its ruler, as what it is counted in */
  children?: ReactNode
}

// The one number a sheet is about: typed, one step more or less, or rolled on the ruler under it.
export function AmountStepper(props: AmountStepperProps): ReactElement {
  const { value, onChange, step, lines, min = 0, max = MOST_AMOUNT, unit, ariaLabel, children } = props
  const { fmt } = useApp()
  const line = lines?.step ?? step
  // while the field is empty the ruler stays where it was
  const [known, setKnown] = useState(value ?? min)
  if (value !== null && value !== known) setKnown(value)
  return (
    <div className="amt">
      <StepButtons
        className="amt-n"
        name={ariaLabel}
        pace={PACE}
        onStep={(direction, count) => {
          onChange(clamp(nextStep(value ?? 0, step, direction, max), min, max))
          if (count && count % STEPS_PER_TICK === 0) haptic('step')
        }}
      >
        <NumberField
          look="large"
          takesSums
          decimals={decimalsIn(line)}
          {...{ value, onChange, max, unit }}
          label={ariaLabel}
        />
      </StepButtons>
      {children}
      <Ruler
        key={line}
        value={known}
        min={min}
        max={max}
        step={line}
        ten={lines?.ten}
        show={(at) => fmt.num(at)}
        onChange={onChange}
      />
    </div>
  )
}
