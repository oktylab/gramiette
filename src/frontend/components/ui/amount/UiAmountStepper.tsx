import { type ReactElement, type ReactNode, useState } from 'react'
import { MOST_AMOUNT } from '@/shared/config/foods/limits'
import { formatDecimals } from '@/frontend/utils/format/formatDecimals'
import { clamp } from '@/shared/utils/numbers'
import { UiNumberField } from '@/frontend/components/ui/field/UiNumberField'
import { useApp } from '@/frontend/hooks/app/useApp'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { uiNextStep } from '@/frontend/utils/ui/uiNextStep'
import { UiRuler } from './UiRuler'
import { UiStepButtons } from './UiStepButtons'
import { UiNumberGroup } from './UiNumberGroup'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiAmountStepperProps {
  value: number | null
  onChange: (value: number | null) => void
  step: number
  lines?: { step: number; ten: number }
  min?: number
  max?: number
  unit?: string | undefined
  ariaLabel: string
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiAmountStepper(props: UiAmountStepperProps): ReactElement {
  const { value, onChange, step, lines, min = 0, max = MOST_AMOUNT, unit, ariaLabel, children } = props
  const { fmt } = useApp()
  const line = lines?.step ?? step
  const [known, setKnown] = useState(value ?? min)
  if (value !== null && value !== known) setKnown(value)
  return (
    <UiNumberGroup look="amount">
      <UiStepButtons
        size="amount"
        name={ariaLabel}
        onStep={(direction, count) => {
          onChange(clamp(uiNextStep(value ?? 0, step, direction, max), min, max))
          if (count && count % 3 === 0) phoneHaptics.feel('step')
        }}
      >
        <UiNumberField
          look="large"
          takes={{ sums: true, decimals: formatDecimals(line), max }}
          {...{ value, onChange, unit }}
          label={ariaLabel}
        />
      </UiStepButtons>
      {children}
      <UiRuler
        key={line}
        value={known}
        min={min}
        max={max}
        step={line}
        ten={lines?.ten}
        show={(at) => fmt.num(at)}
        onChange={onChange}
      />
    </UiNumberGroup>
  )
}
