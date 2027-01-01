import type { ReactElement } from 'react'
import { UiNumberField } from '@/frontend/components/ui'
import { tenths } from '@/shared/utils/numbers'
import { kgToLb, lbToKg } from '@/shared/utils/units'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface BodyWeightFieldProps {
  label: string
  kg: number | null
  look?: 'row' | 'large' | 'asked'
  onChange: (kg: number | null) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function BodyWeightField({ label, kg, look, onChange }: BodyWeightFieldProps): ReactElement {
  const { user } = useApp()
  const isImperial = user.unitSystem === 'imperial'
  const shown = (known: number): number => tenths(isImperial ? kgToLb(known) : known)
  const inKg = (typed: number): number => (isImperial ? lbToKg(typed) : typed)
  return (
    <UiNumberField
      look={look}
      takes={{ decimals: 1 }}
      label={label}
      unit={isImperial ? 'lb' : 'kg'}
      value={kg === null ? null : shown(kg)}
      onChange={(typed) => onChange(typed === null ? null : inKg(typed))}
    />
  )
}
