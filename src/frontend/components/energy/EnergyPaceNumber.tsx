import { type ReactElement, useState } from 'react'
import { UiStepper, UiRowFrame, UiRowPart } from '@/frontend/components/ui'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface EnergyPaceNumberProps {
  label: string
  unit: string
  value: number
  digits: number
  step: number
  onEditing?: (isTyping: boolean) => void
  onChange: (value: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function EnergyPaceNumber({
  label,
  unit,
  value,
  digits,
  step,
  onEditing,
  onChange,
}: EnergyPaceNumberProps): ReactElement {
  const [typed, setTyped] = useState<{ value: number | null } | null>(null)
  const rounded = Number(value.toFixed(digits))

  function startTyping({ target }: { target: EventTarget }): void {
    if (!(target instanceof HTMLInputElement)) return
    setTyped({ value: rounded })
    onEditing?.(true)
  }

  function stopTyping(): void {
    setTyped(null)
    onEditing?.(false)
  }

  function change(next: number | null): void {
    if (typed) setTyped({ value: next })
    if (next !== null) onChange(next)
  }

  return (
    <UiRowFrame look="field">
      <UiRowPart look="label">{label}</UiRowPart>
      <div role="presentation" className="w-192 max-w-full" onFocus={startTyping} onBlur={stopTyping}>
        <UiStepper
          value={typed ? typed.value : rounded}
          step={step}
          isRound
          unit={unit}
          ariaLabel={label}
          onChange={change}
        />
      </div>
    </UiRowFrame>
  )
}
