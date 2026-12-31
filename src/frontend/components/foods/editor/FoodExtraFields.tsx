import type { ReactElement } from 'react'
import { LETTERS } from '@/shared/config/foods/limits'
import { UiFold, UiSection, UiTextField } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodDraftChange } from '@/frontend/hooks/foods/sheet/useFoodDraft'
import { restCodes } from '@/frontend/utils/foods/foodDraft'
import { FoodAmountRow } from './FoodAmountRow'
import { FoodFieldRow } from './FoodFieldRow'
import { FoodNutrientFieldRows } from './FoodNutrientFieldRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodExtraFieldsProps extends FoodDraftChange {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodExtraFields({ draft, onChange }: FoodExtraFieldsProps): ReactElement {
  const { t, fmt } = useApp()
  const { brand, barcode, unit, isPerPortion, portion, pack, values } = draft
  const size = portion.size ? fmt.grams(portion.size, unit) : null
  const portionText = [portion.label, size].filter(Boolean).join(', ') || null
  const rest = restCodes()
  const filled = rest.filter((code) => typeof values[code] === 'number').length
  return (
    <UiSection look="table">
      <UiFold isInCard title={t('food.portionAndPack')} value={portionText}>
        <FoodFieldRow label={t('food.ownPortionName')}>
          <UiTextField
            isInRow
            label={t('food.ownPortionName')}
            enterKeyHint="next"
            value={portion.label}
            maxLength={LETTERS.portion}
            onChange={(label) => onChange({ portion: { ...portion, label } })}
            placeholder={t('food.portionExample')}
          />
        </FoodFieldRow>
        {!isPerPortion && (
          <FoodAmountRow
            label={t('food.portionWeight')}
            unit={unit}
            value={portion.size}
            onChange={(next) => onChange({ portion: { ...portion, size: next } })}
          />
        )}
        <FoodAmountRow
          label={t('food.packWeight')}
          unit={unit}
          value={pack}
          onChange={(next) => onChange({ pack: next })}
        />
      </UiFold>
      <UiFold isInCard title={t('food.brandAndCode')} value={brand || barcode || null}>
        <FoodFieldRow label={t('food.brand')}>
          <UiTextField
            isInRow
            label={t('food.brand')}
            enterKeyHint="next"
            value={brand}
            maxLength={LETTERS.brand}
            onChange={(name) => onChange({ brand: name })}
          />
        </FoodFieldRow>
        <FoodFieldRow label={t('food.barcode')}>
          <UiTextField
            isInRow
            label={t('food.barcode')}
            inputMode="numeric"
            enterKeyHint="done"
            value={barcode}
            maxLength={LETTERS.barcode}
            onChange={(code) => onChange({ barcode: code.replace(/\D/g, '') })}
          />
        </FoodFieldRow>
      </UiFold>
      <UiFold isInCard title={t('food.moreNutrients')} value={filled > 0 ? filled : null}>
        <FoodNutrientFieldRows codes={rest} {...{ draft, onChange }} />
      </UiFold>
    </UiSection>
  )
}
