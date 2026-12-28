'use client'
import type { ReactElement } from 'react'
import { Fold, Section, Segmented } from '@/components/ui'
import { NUTRIENT_CODES } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import { AmountRow } from './AmountRow'
import { type FieldCode, fieldUnit } from './foodDraft'
import type { DraftProps } from './useFoodDraft'

// In the order of a packet in Europe, so that it is typed from top to bottom. Every other nutrient is folded away.
const LABEL: FieldCode[] = ['energy', 'fat', 'saturated_fat', 'carbohydrate', 'sugars', 'fibre', 'protein', 'salt']
const PARTS: FieldCode[] = ['saturated_fat', 'sugars']
const ABOVE: readonly string[] = ['water', ...LABEL]
const REST = NUTRIENT_CODES.flatMap((code) => (code === 'sodium' || ABOVE.includes(code) ? [] : [code]))

// What the values are for, then the values.
export function NutrientFields({ draft, onChange }: DraftProps): ReactElement {
  const { t, user } = useApp()
  const { values, unit, isPerPortion, portion } = draft
  const rowOf = (code: FieldCode): ReactElement => (
    <AmountRow
      key={code}
      name={code}
      label={t(`nutrient.${code}`)}
      unit={fieldUnit(code, user.energyUnit === 'kj')}
      isPart={PARTS.includes(code)}
      value={values[code] ?? null}
      onChange={(value) => onChange({ values: { ...values, [code]: value } })}
    />
  )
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
        {LABEL.map(rowOf)}
      </Section>
      <Fold title={t('food.moreNutrients')}>{REST.map(rowOf)}</Fold>
    </>
  )
}
