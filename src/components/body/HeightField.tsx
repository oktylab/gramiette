import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import { tenths } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { cmToFeet, feetToCm } from './heightText'

interface HeightFieldProps {
  label: string
  cm: number | null
  look?: 'row' | 'large'
  isQuiet?: boolean
  onChange: (cm: number | null) => void
}

export function HeightField({ label, cm, look, isQuiet, onChange }: HeightFieldProps): ReactElement {
  const { user } = useApp()
  if (user.unitSystem !== 'imperial') {
    return (
      <NumberField
        look={look}
        autoFocus={look === 'large' && !isQuiet}
        label={label}
        unit="cm"
        value={cm === null ? null : tenths(cm)}
        onChange={onChange}
      />
    )
  }
  const { feet, inches } = cm === null ? { feet: null, inches: null } : cmToFeet(cm)
  const change = (ft: number | null, inch: number | null): void =>
    onChange(ft === null && inch === null ? null : feetToCm({ feet: ft ?? 0, inches: inch ?? 0 }))
  return (
    <span className="flex gap-2 numf-pair">
      <NumberField look={look} label={`${label}, ft`} unit="ft" value={feet} onChange={(ft) => change(ft, inches)} />
      <NumberField
        look={look}
        label={`${label}, in`}
        unit="in"
        value={inches}
        onChange={(inch) => change(feet, inch)}
      />
    </span>
  )
}
