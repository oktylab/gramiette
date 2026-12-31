import type { ReactElement } from 'react'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodDraftChange } from '@/frontend/hooks/foods/sheet/useFoodDraft'
import { fieldUnit, type FoodFieldCode } from '@/frontend/utils/foods/foodDraft'
import { FoodAmountRow } from './FoodAmountRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodNutrientFieldRowsProps extends FoodDraftChange {
  codes: readonly FoodFieldCode[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodNutrientFieldRows({
  codes,
  draft: { values },
  onChange,
}: FoodNutrientFieldRowsProps): ReactElement[] {
  const { t, user } = useApp()
  return codes.map((code) => {
    const macro = MACRO_CODES.find((one) => one === code)
    return (
      <FoodAmountRow
        key={code}
        name={code}
        label={t(`nutrient.${code}`)}
        unit={fieldUnit(code, user.energyUnit === 'kj')}
        color={macro && NUTRIENT_MACRO_COLOR[macro]}
        isPart={code === 'saturated_fat' || code === 'sugars'}
        value={values[code] ?? null}
        onChange={(value) => onChange({ values: { ...values, [code]: value } })}
      />
    )
  })
}
