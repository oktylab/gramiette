'use client'
import type { ReactElement } from 'react'
import { NumField, Row, SelectRow } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { unitWord } from '@/page/format/portionWords'
import type { LabelFieldsProps } from './NameFields'

const UNITS = ['capsule', 'tablet', 'softgel', 'scoop', 'gummy', 'g', 'ml']

export function ServingRows({ label, onChange }: LabelFieldsProps): ReactElement {
  const { t } = useApp()
  const { quantity, unit } = label
  const units = UNITS.includes(unit) ? UNITS : [...UNITS, unit]
  return (
    <div className="sect-b">
      <Row title={t('supplements.serving')}>
        <NumField
          label={t('supplements.serving')}
          value={quantity}
          onChange={(typed) => onChange({ quantity: typed })}
          digits={4}
        />
      </Row>
      <SelectRow
        title={t('supplements.unit')}
        value={unit}
        onChange={(chosen) => onChange({ unit: chosen })}
        options={units.map((value) => ({ value, label: unitWord(value, t) }))}
      />
    </div>
  )
}
