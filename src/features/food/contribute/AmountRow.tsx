import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import { FieldRow } from './FieldRow'

interface AmountRowProps {
  label: string
  unit: string
  value: number | null
  onChange: (value: number | null) => void
  isPart?: boolean
  /** of a macro */
  color?: string | undefined
  autoFocus?: boolean
  /** in the empty field, 0 without it */
  placeholder?: string | undefined
  /** the form finds it by this */
  name?: string
}

export function AmountRow({
  label,
  unit,
  value,
  onChange,
  isPart,
  color,
  name,
  ...given
}: AmountRowProps): ReactElement {
  return (
    <FieldRow {...{ label, isPart, color }}>
      <NumberField
        takesSums
        {...given}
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
