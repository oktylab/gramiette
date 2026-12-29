'use client'
import type { ReactElement } from 'react'
import { Section, TextField } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { useApp } from '@/page/app/useApp'
import { AmountRow } from './AmountRow'
import { FieldRow } from './FieldRow'
import type { DraftProps } from './useFoodDraft'

// What a food can do without: a portion to log it by, the pack, and what the shop calls it.
export function ExtraFields({ draft, onChange }: DraftProps): ReactElement {
  const { t } = useApp()
  const { brand, barcode, unit, isPerPortion, portion, pack } = draft
  return (
    <Section title={t('food.optional')} className="fform-s fextra">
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
      <AmountRow label={t('food.packWeight')} unit={unit} value={pack} onChange={(size) => onChange({ pack: size })} />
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
    </Section>
  )
}
