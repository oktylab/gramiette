import type { ReactElement } from 'react'
import { AmountField } from '@/components/ui'
import { FieldRow } from './FieldRow'

interface AmountRowProps {
  label: string
  unit: string
  value: number | null
  onChange: (value: number | null) => void
  isPart?: boolean
  /** the form finds it by this */
  name?: string
}

export function AmountRow({ label, unit, value, onChange, isPart, name }: AmountRowProps): ReactElement {
  return (
    <FieldRow label={label} unit={unit} isPart={isPart}>
      <AmountField
        className="field num fval"
        name={name}
        enterKeyHint="next"
        value={value}
        onChange={onChange}
        ariaLabel={`${label}, ${unit}`}
      />
    </FieldRow>
  )
}
