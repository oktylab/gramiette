import type { ReactNode } from 'react'
import { NumField } from '@/components/ui'
import { tenths } from '@/domain/numbers'
import { kgToLb, lbToKg } from '@/domain/units'
import { useApp } from '@/page/app/useApp'

interface Props {
  label: string
  kg: number | null
  onChange: (kg: number | null) => void
}

const DIGITS = 4

// In the unit of the person, handed over in kg.
export function WeightField({ label, kg, onChange }: Props): ReactNode {
  const { user } = useApp()
  const isImperial = user.unitSystem === 'imperial'
  const shown = (known: number): number => tenths(isImperial ? kgToLb(known) : known)
  const inKg = (typed: number): number => (isImperial ? lbToKg(typed) : typed)
  return (
    <NumField
      label={label}
      digits={DIGITS}
      unit={isImperial ? 'lb' : 'kg'}
      value={kg === null ? null : shown(kg)}
      onChange={(typed) => onChange(typed === null ? null : inKg(typed))}
    />
  )
}
