import type { ReactElement } from 'react'
import { NumberField, Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { type TargetField, targetName, unitOf } from './targetField'

interface TargetRowProps {
  field: TargetField
  value: number | undefined
  onChange: (value: number | undefined) => void
}

export function TargetRow({ field, value, onChange }: TargetRowProps): ReactElement {
  const { t, fmt } = useApp()
  const { unit, shown, stored } = unitOf(field, fmt)
  const name = targetName(field, t)
  return (
    <Row title={name}>
      <NumberField
        label={name}
        unit={unit}
        value={value === undefined ? null : shown(value)}
        onChange={(typed) => onChange(typed === null ? undefined : stored(typed))}
      />
    </Row>
  )
}
