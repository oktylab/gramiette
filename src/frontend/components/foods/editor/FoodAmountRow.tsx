import type { ReactElement } from 'react'
import { UiNumberField } from '@/frontend/components/ui'
import { FoodFieldRow } from './FoodFieldRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodAmountRowProps {
  label: string
  unit: string
  value: number | null
  onChange: (value: number | null) => void
  isPart?: boolean
  color?: string | undefined
  hasFocus?: boolean
  placeholder?: string | undefined
  name?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodAmountRow({
  label,
  unit,
  value,
  onChange,
  isPart,
  color,
  name,
  hasFocus,
  ...given
}: FoodAmountRowProps): ReactElement {
  return (
    <FoodFieldRow {...{ label, isPart, color }}>
      <UiNumberField
        takes={{ sums: true }}
        {...given}
        name={name}
        hasFocus={hasFocus}
        enterKeyHint="next"
        value={value}
        onChange={onChange}
        label={`${label}, ${unit}`}
        unit={unit}
      />
    </FoodFieldRow>
  )
}
