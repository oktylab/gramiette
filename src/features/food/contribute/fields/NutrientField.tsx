import type { ReactElement } from 'react'
import { MACROS } from '@/components/food/item/macros'
import { useApp } from '@/page/app/useApp'
import { AmountRow } from './AmountRow'
import { type FieldCode, fieldUnit } from '@/features/food/contribute/foodDraft'
import type { DraftProps } from '@/features/food/contribute/useFoodDraft'
import { PARTS } from './NutrientField.const'

interface NutrientFieldProps extends DraftProps {
  code: FieldCode
}

export function NutrientField({ code, draft: { values }, onChange }: NutrientFieldProps): ReactElement {
  const { t, user } = useApp()
  return (
    <AmountRow
      name={code}
      label={t(`nutrient.${code}`)}
      unit={fieldUnit(code, user.energyUnit === 'kj')}
      color={MACROS.find((macro) => macro.code === code)?.color}
      isPart={PARTS.includes(code)}
      value={values[code] ?? null}
      onChange={(value) => onChange({ values: { ...values, [code]: value } })}
    />
  )
}
