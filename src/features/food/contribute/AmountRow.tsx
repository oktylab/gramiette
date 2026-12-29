import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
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
    <FieldRow label={label} isPart={isPart}>
      <NumberField
        takesSums
        name={name}
        enterKeyHint="next"
        value={value}
        onChange={onChange}
        label={`${label}, ${unit}`}
        unit={unit}
      />
    </FieldRow>
  )
}
