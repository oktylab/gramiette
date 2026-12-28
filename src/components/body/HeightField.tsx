import type { ReactNode } from 'react'
import { NumField } from '@/components/ui'
import { tenths } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { cmToFeet, feetToCm } from './feet'

interface Props {
  label: string
  cm: number | null
  onChange: (cm: number | null) => void
}

// In the units of the person, handed over in cm.
export function HeightField({ label, cm, onChange }: Props): ReactNode {
  const { user } = useApp()
  if (user.unitSystem !== 'imperial') {
    return <NumField label={label} unit="cm" value={cm === null ? null : tenths(cm)} onChange={onChange} />
  }
  const { feet, inches } = cm === null ? { feet: null, inches: null } : cmToFeet(cm)
  const change = (ft: number | null, inch: number | null): void =>
    onChange(ft === null && inch === null ? null : feetToCm({ feet: ft ?? 0, inches: inch ?? 0 }))
  return (
    <span className="flex gap-2">
      <NumField label={`${label}, ft`} digits={2} unit="ft" value={feet} onChange={(ft) => change(ft, inches)} />
      <NumField label={`${label}, in`} digits={2} unit="in" value={inches} onChange={(inch) => change(feet, inch)} />
    </span>
  )
}
