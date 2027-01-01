import type { ReactElement } from 'react'
import { UiNumberField, UiRow } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { type YouTargetField, targetName, unitOf } from '@/frontend/features/you/utils/plan/youTargetField'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouTargetRowProps {
  field: YouTargetField
  value: number | undefined
  onChange: (value: number | undefined) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouTargetRow({ field, value, onChange }: YouTargetRowProps): ReactElement {
  const { t, fmt } = useApp()
  const { unit, shown, stored } = unitOf(field, fmt)
  const name = targetName(field, t)
  return (
    <UiRow look="field" title={name}>
      <UiNumberField
        label={name}
        unit={unit}
        value={value === undefined ? null : shown(value)}
        onChange={(typed) => onChange(typed === null ? undefined : stored(typed))}
      />
    </UiRow>
  )
}
