'use client'
import { type ReactElement, type ReactNode, useState } from 'react'
import { NumberField } from '@/components/ui/field/NumberField'
import { MOST_AMOUNT } from '@/config/limits'
import { clamp, decimalsIn } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/device'
import { AMOUNT_PACE, nextStep } from './nextStep'
import { Ruler } from './Ruler'
import { StepButtons } from './StepButtons'

const STEPS_PER_TICK = 3

interface AmountStepperProps {
  value: number | null
  onChange: (value: number | null) => void
  step: number
  lines?: { step: number; ten: number } | undefined
  min?: number
  max?: number
  unit?: string
  ariaLabel: string
  children?: ReactNode
}

export function AmountStepper(props: AmountStepperProps): ReactElement {
  const { value, onChange, step, lines, min = 0, max = MOST_AMOUNT, unit, ariaLabel, children } = props
  const { fmt } = useApp()
  const line = lines?.step ?? step
  const [known, setKnown] = useState(value ?? min)
  if (value !== null && value !== known) setKnown(value)
  return (
    <div className="amt">
      <StepButtons
        className="amt-n"
        name={ariaLabel}
        pace={AMOUNT_PACE}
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
