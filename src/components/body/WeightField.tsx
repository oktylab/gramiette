import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import { tenths } from '@/domain/numbers'
import { kgToLb, lbToKg } from '@/domain/units'
import { useApp } from '@/page/app/useApp'

interface WeightFieldProps {
  label: string
  kg: number | null
  look?: 'row' | 'large'
  onChange: (kg: number | null) => void
}

// In the unit of the person, handed over in kg.
export function WeightField({ label, kg, look, onChange }: WeightFieldProps): ReactElement {
  const { user } = useApp()
  const isImperial = user.unitSystem === 'imperial'
  const shown = (known: number): number => tenths(isImperial ? kgToLb(known) : known)
  const inKg = (typed: number): number => (isImperial ? lbToKg(typed) : typed)
  return (
    <NumberField
      look={look}
      decimals={1}
      label={label}
      unit={isImperial ? 'lb' : 'kg'}
      value={kg === null ? null : shown(kg)}
      onChange={(typed) => onChange(typed === null ? null : inKg(typed))}
    />
  )
}
