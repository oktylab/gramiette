import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'

interface NumberRowProps {
  label: string
  value: number | null
  max?: number
  unit?: string
  onChange: (value: number | null) => void
}

export function NumberRow({ label, value, max, unit, onChange }: NumberRowProps): ReactElement {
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
