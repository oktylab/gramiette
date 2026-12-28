'use client'
import type { ReactElement } from 'react'
import { SelectRow } from '@/components/ui'
import type { Compound } from '@/contracts/supplements'
import { NUTRIENT_CODES } from '@/domain/nutrients'
import { AMOUNT_BASES } from '@/domain/supplements'
import { useApp } from '@/page/app/useApp'
import type { LabelRow } from './label'

interface MeaningRowsProps {
  row: LabelRow
  compounds: Compound[]
  onChange: (row: LabelRow) => void
}

// Whether the amount is the nutrient itself, the weight of a chemical form, or no nutrient at all.
export function MeaningRows({ row, compounds, onChange }: MeaningRowsProps): ReactElement {
  const { t } = useApp()
  const { basis, nutrient, compound } = row
  const choose = (chosen: Partial<LabelRow>): void => onChange({ ...row, ...chosen, set: true })
  return (
    <div className="sect-b">
      <SelectRow
        title={t('supplements.amountIs')}
        value={basis}
        onChange={(chosen) => choose({ basis: chosen })}
        options={AMOUNT_BASES.map((value) => ({ value, label: t(`supplements.basis.${value}`) }))}
      />
      {basis === 'nutrient' && (
        <SelectRow<LabelRow['nutrient']>
          title={t('supplements.nutrient')}
          value={nutrient}
          onChange={(chosen) => choose({ nutrient: chosen, form: undefined })}
          searchPlaceholder={t('supplements.searchNutrient')}
          options={[
            { value: '', label: t('supplements.choose') },
            ...NUTRIENT_CODES.filter((code) => code !== 'water').map((code) => ({
              value: code,
              label: t(`nutrient.${code}`),
            })),
          ]}
        />
      )}
      {basis === 'compound' && (
        <SelectRow
          title={t('supplements.chemicalForm')}
          value={compound}
          onChange={(chosen) => choose({ compound: chosen, form: undefined })}
          searchPlaceholder={t('supplements.searchForm')}
          options={[
            { value: '', label: t('supplements.otherForm') },
            ...compounds.map(({ id, name, formula }) => ({ value: id, label: name, subtitle: formula })),
          ]}
        />
      )}
    </div>
  )
}
