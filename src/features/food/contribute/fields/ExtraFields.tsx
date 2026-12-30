'use client'
import type { ReactElement } from 'react'
import { Fold, TextField, WriteTable } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import { AmountRow } from './AmountRow'
import { FieldRow } from './FieldRow'
import { NutrientField } from './NutrientField'
import { REST } from './NutrientFields.const'
import type { DraftProps } from '@/features/food/contribute/useFoodDraft'

// What a food can do without, each closed under its name, with what is written there already beside it.
export function ExtraFields({ draft, onChange }: DraftProps): ReactElement {
  const { t, fmt } = useApp()
  const { brand, barcode, unit, isPerPortion, portion, pack, values } = draft
  const size = portion.size ? fmt.grams(portion.size, unit) : null
  const portionText = [portion.label, size].filter(Boolean).join(', ') || null
  const filled = REST.filter((code) => typeof values[code] === 'number').length
  return (
    <WriteTable>
      <Fold isInCard title={t('food.portionAndPack')} value={portionText}>
        <FieldRow label={t('food.ownPortionName')}>
          <TextField
            isInRow
            label={t('food.ownPortionName')}
            enterKeyHint="next"
            value={portion.label}
            maxLength={LETTERS.portion}
            onChange={(label) => onChange({ portion: { ...portion, label } })}
            placeholder={t('food.portionExample')}
          />
        </FieldRow>
        {!isPerPortion && (
          <AmountRow
            label={t('food.portionWeight')}
            unit={unit}
            value={portion.size}
            onChange={(size) => onChange({ portion: { ...portion, size } })}
          />
        )}
        <AmountRow
          label={t('food.packWeight')}
          unit={unit}
          value={pack}
          onChange={(size) => onChange({ pack: size })}
        />
      </Fold>
      <Fold isInCard title={t('food.brandAndCode')} value={brand || barcode || null}>
        <FieldRow label={t('food.brand')}>
          <TextField
            isInRow
            label={t('food.brand')}
            enterKeyHint="next"
            value={brand}
            maxLength={LETTERS.brand}
            onChange={(name) => onChange({ brand: name })}
          />
        </FieldRow>
        <FieldRow label={t('food.barcode')}>
          <TextField
            isInRow
            label={t('food.barcode')}
            inputMode="numeric"
            enterKeyHint="done"
            value={barcode}
            maxLength={LETTERS.barcode}
            onChange={(code) => onChange({ barcode: code.replace(/\D/g, '') })}
          />
        </FieldRow>
      </Fold>
      <Fold isInCard title={t('food.moreNutrients')} value={filled > 0 ? filled : null}>
        {REST.map((code) => (
          <NutrientField key={code} {...{ code, draft, onChange }} />
        ))}
      </Fold>
    </WriteTable>
  )
}
