import type { ReactElement } from 'react'
import { clamp, hundredths } from '@/shared/utils/numbers'
import { UiNumberField } from '@/frontend/components/ui/field/UiNumberField'
import type { UiDirection } from '@/frontend/hooks/ui/useUiHeldSteps'
import { uiNextStep } from '@/frontend/utils/ui/uiNextStep'
import { UiStepButtons } from './UiStepButtons'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiStepperProps {
  value: number | null
  onChange: (value: number | null) => void
  step?: number
  isRound?: boolean
  min?: number
  max?: number
  unit?: string
  label?: string
  ariaLabel?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiStepper({
  value,
  onChange,
  step = 1,
  isRound,
  min = 0,
  max = Infinity,
  unit,
  label,
  ariaLabel = label,
}: UiStepperProps): ReactElement {
  function moveBy(direction: UiDirection): void {
    const now = value ?? 0
    onChange(clamp(isRound ? uiNextStep(now, step, direction, max) : hundredths(now + direction * step), min, max))
  }

  const stepper = (
    <UiStepButtons size="small" name={ariaLabel} onStep={moveBy}>
      <UiNumberField look="step" label={ariaLabel ?? ''} value={value} onChange={onChange} unit={unit} />
    </UiStepButtons>
  )
  return label ? (
    <div className="grid min-w-0 gap-7">
      <span className="text-14 text-label-2">{label}</span>
      {stepper}
    </div>
  ) : (
    stepper
  )
}
