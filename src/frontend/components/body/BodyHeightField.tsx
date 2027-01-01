import type { ReactElement } from 'react'
import { UiNumberField, UiNumberGroup } from '@/frontend/components/ui'
import { tenths } from '@/shared/utils/numbers'
import { useApp } from '@/frontend/hooks/app/useApp'
import { cmToFeet, feetToCm } from '@/frontend/utils/body/bodyHeightText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface BodyHeightFieldProps {
  label: string
  cm: number | null
  look?: 'row' | 'large' | 'asked'
  isQuiet?: boolean
  onChange: (cm: number | null) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function BodyHeightField({ label, cm, look, isQuiet, onChange }: BodyHeightFieldProps): ReactElement {
  const { user } = useApp()
  if (user.unitSystem !== 'imperial') {
    return (
      <UiNumberField
        look={look}
        hasFocus={look === 'large' && !isQuiet}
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
    <UiNumberGroup look="pair">
      <UiNumberField look={look} label={`${label}, ft`} unit="ft" value={feet} onChange={(ft) => change(ft, inches)} />
      <UiNumberField
        look={look}
        label={`${label}, in`}
        unit="in"
        value={inches}
        onChange={(inch) => change(feet, inch)}
      />
    </UiNumberGroup>
  )
}
