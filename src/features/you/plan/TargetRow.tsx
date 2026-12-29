import type { ReactElement } from 'react'
import { NumField, Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { targetName, type TargetField, unitOf } from './targetFields'

interface TargetRowProps {
  field: TargetField
  value: number | undefined
  onChange: (value: number | undefined) => void
}

// A target, and the field to change it.
export function TargetRow({ field, value, onChange }: TargetRowProps): ReactElement {
  const { t, fmt } = useApp()
  const { unit, digits, shown, stored } = unitOf(field, fmt)
  const name = targetName(field, t)
  return (
    <Row title={name}>
      <NumField
        label={name}
        digits={digits}
        unit={unit}
        value={value === undefined ? null : shown(value)}
        onChange={(typed) => onChange(typed === null ? undefined : stored(typed))}
      />
    </Row>
  )
}
