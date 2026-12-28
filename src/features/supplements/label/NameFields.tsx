'use client'
import type { ReactElement } from 'react'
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
        maxLength={200}
        value={label.name}
        onChange={({ target }) => onChange({ name: target.value })}
        placeholder={t('supplements.name')}
        aria-label={t('supplements.name')}
      />
      <input
        className="field"
        maxLength={120}
        value={label.brand}
        onChange={({ target }) => onChange({ brand: target.value })}
        placeholder={t('supplements.brand')}
        aria-label={t('supplements.brand')}
      />
    </div>
  )
}
