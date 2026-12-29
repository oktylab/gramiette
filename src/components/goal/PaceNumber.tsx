import { type ReactElement, useState } from 'react'
import { Stepper } from '@/components/ui'

interface PaceNumberProps {
  label: string
  unit: string
  /** as shown, before rounding */
  value: number
  digits: number
  step: number
  onTyping?: (isTyping: boolean) => void
  onChange: (value: number) => void
}

// What is being typed stays as typed, whatever the plan makes of it.
export function PaceNumber({ label, unit, value, digits, step, onTyping, onChange }: PaceNumberProps): ReactElement {
  const [typed, setTyped] = useState<{ value: number | null } | null>(null)
  const rounded = Number(value.toFixed(digits))

  function startTyping({ target }: { target: EventTarget }): void {
    if (!(target instanceof HTMLInputElement)) return
    setTyped({ value: rounded })
    onTyping?.(true)
  }

  function stopTyping(): void {
    setTyped(null)
    onTyping?.(false)
  }

  function change(next: number | null): void {
    if (typed) setTyped({ value: next })
    if (next !== null) onChange(next)
  }

  return (
    <div className="lrow">
      <span className="lrow-m lrow-t">{label}</span>
      <div className="w-48 max-w-full" onFocus={startTyping} onBlur={stopTyping}>
        <Stepper
          value={typed ? typed.value : rounded}
          step={step}
          isRound
          unit={unit}
          ariaLabel={label}
          onChange={change}
        />
      </div>
    </div>
  )
}
