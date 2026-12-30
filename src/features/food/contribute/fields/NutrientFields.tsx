'use client'
import type { ReactElement } from 'react'
import { Icon, Menu, WriteTable } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { AmountRow } from './AmountRow'
import { NutrientField } from './NutrientField'
import type { DraftProps } from '@/features/food/contribute/useFoodDraft'
import { LABEL } from './NutrientFields.const'

// The label of the packet: what it is for at the top, then its lines in their order.
export function NutrientFields({ draft, onChange }: DraftProps): ReactElement {
  const { t } = useApp()
  const { unit, isPerPortion, portion } = draft
  const bases = [
    { label: t('food.per', { v: '100 g' }), checked: !isPerPortion && unit === 'g', basis: { unit: 'g' } as const },
    { label: t('food.per', { v: '100 ml' }), checked: !isPerPortion && unit === 'ml', basis: { unit: 'ml' } as const },
    { label: t('food.perPortion'), checked: isPerPortion, basis: null },
  ]
  const pill = (
    <Menu
      label={t('food.basis')}
      className="val"
      items={bases.map(({ label, checked, basis }) => ({
        label,
        checked,
        onClick: () => onChange(basis ? { isPerPortion: false, ...basis } : { isPerPortion: true }),
      }))}
    >
      {bases.find(({ checked }) => checked)?.label}
      <Icon name="chevronDown" />
    </Menu>
  )
  return (
    <WriteTable title={t('food.nutrition')} action={pill}>
      {isPerPortion && (
        <AmountRow
          name="portion"
          label={t('food.portionWeight')}
          unit={unit}
          value={portion.size}
          onChange={(size) => onChange({ portion: { ...portion, size } })}
        />
      )}
      {LABEL.map((code) => (
        <NutrientField key={code} {...{ code, draft, onChange }} />
      ))}
    </WriteTable>
  )
}
