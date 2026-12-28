import type { ReactElement } from 'react'
import { NumField, Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { targetName, type TargetField, unitOf } from './targetFields'

interface TargetRowProps {
  field: TargetField
  value: number | undefined
  /** percent of the energy */
  share?: number
  onChange: (value: number | undefined) => void
}

// A target, and the field to change it.
export function TargetRow({ field, value, share, onChange }: TargetRowProps): ReactElement {
  const { t, fmt } = useApp()
  const { unit, digits, shown, stored } = unitOf(field, fmt)
  const name = targetName(field, t)
  return (
    <Row title={name} value={share === undefined ? undefined : <span className="num text-[.875rem]">{share} %</span>}>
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
