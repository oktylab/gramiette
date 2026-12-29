import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'

interface CorrectRowProps {
  label: string
  value: number | null
  max?: number
  unit?: string
  onChange: (value: number | null) => void
}

export function CorrectRow({ label, value, max, unit, onChange }: CorrectRowProps): ReactElement {
  return (
    <div className="lrow">
      <span className="lrow-m">{label}</span>
      <NumberField
        label={label}
        value={value}
        {...(max !== undefined && { max })}
        {...(unit !== undefined && { unit })}
        onChange={onChange}
      />
    </div>
  )
}
