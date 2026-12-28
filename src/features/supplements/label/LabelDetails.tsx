'use client'
import type { ReactElement } from 'react'
import { Fold, NumField, Row, SelectRow } from '@/components/ui'
import { SUPPLEMENT_CATEGORIES } from '@/domain/supplementCategories'
import { SUPPLEMENT_FORMS } from '@/domain/supplements'
import { useApp } from '@/page/app/useApp'
import type { LabelFieldsProps } from './NameFields'

interface LabelDetailsProps extends LabelFieldsProps {
  isOpen: boolean
}

export function LabelDetails({ label, onChange, isOpen }: LabelDetailsProps): ReactElement {
  const { t } = useApp()
  const { category, form, weight, perPack, barcode } = label
  return (
    <Fold title={t('supplements.details')} open={isOpen}>
      <SelectRow
        title={t('supplements.category')}
        value={category}
        onChange={(chosen) => onChange({ category: chosen })}
        options={SUPPLEMENT_CATEGORIES.map((value) => ({ value, label: t(`supplements.cat.${value}`) }))}
      />
      <SelectRow
        title={t('supplements.form')}
        value={form}
        onChange={(chosen) => onChange({ form: chosen })}
        options={SUPPLEMENT_FORMS.map((value) => ({ value, label: t(`supplements.form.${value}`) }))}
      />
      <Row title={t('supplements.servingWeight')}>
        <NumField
          label={t('supplements.servingWeight')}
          value={weight}
          onChange={(typed) => onChange({ weight: typed })}
          unit="g"
          digits={4}
        />
      </Row>
      <Row title={t('supplements.perPack')}>
        <NumField
          label={t('supplements.perPack')}
          value={perPack}
          onChange={(typed) => onChange({ perPack: typed })}
          digits={4}
        />
      </Row>
      <div className="p-[18px]">
        <input
          className="field num"
          inputMode="numeric"
          value={barcode}
          onChange={({ target }) => onChange({ barcode: target.value.replace(/\D/g, '') })}
          placeholder={t('supplements.barcode')}
          aria-label={t('supplements.barcode')}
        />
      </div>
    </Fold>
  )
}
