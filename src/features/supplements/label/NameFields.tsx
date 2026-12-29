'use client'
import type { ReactElement } from 'react'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import type { Label } from './label'

export interface LabelFieldsProps {
  label: Label
  onChange: (change: Partial<Label>) => void
}

export function NameFields({ label, onChange }: LabelFieldsProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="col">
      <input
        className="field"
        maxLength={LETTERS.supplementName}
        value={label.name}
        onChange={({ target }) => onChange({ name: target.value })}
        placeholder={t('supplements.name')}
        aria-label={t('supplements.name')}
      />
      <input
        className="field"
        maxLength={LETTERS.brand}
        value={label.brand}
        onChange={({ target }) => onChange({ brand: target.value })}
        placeholder={t('supplements.brand')}
        aria-label={t('supplements.brand')}
      />
    </div>
  )
}
