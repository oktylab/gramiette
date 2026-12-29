'use client'
import type { ReactElement } from 'react'
import { Fold, Section, Segmented } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { AmountRow } from './AmountRow'
import { NutrientField } from './NutrientField'
import type { DraftProps } from './useFoodDraft'
import { LABEL, REST } from './NutrientFields.const'

// What the values are for, then the values.
export function NutrientFields({ draft, onChange }: DraftProps): ReactElement {
  const { t } = useApp()
  const { unit, isPerPortion, portion } = draft
  return (
    <>
      <Section title={t('food.nutrition')} className="fform-s">
        <div className="fbasis">
          <Segmented
            label={t('food.basis')}
            value={isPerPortion ? 'portion' : unit}
            onChange={(next) =>
              onChange(next === 'portion' ? { isPerPortion: true } : { isPerPortion: false, unit: next })
            }
            options={[
              { value: 'g', label: t('food.per', { v: '100 g' }) },
              { value: 'ml', label: t('food.per', { v: '100 ml' }) },
              { value: 'portion', label: t('food.perPortion') },
            ]}
          />
        </div>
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
      </Section>
      <Fold title={t('food.moreNutrients')}>
        {REST.map((code) => (
          <NutrientField key={code} {...{ code, draft, onChange }} />
        ))}
      </Fold>
    </>
  )
}
