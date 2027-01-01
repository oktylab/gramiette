import type { ReactElement } from 'react'
import { UiIcon, UiMenu, UiSection } from '@/frontend/components/ui'
import { NUTRIENT_LABEL_CODES } from '@/frontend/config/nutrients/nutrient'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodDraftChange } from '@/frontend/hooks/foods/sheet/useFoodDraft'
import { FoodAmountRow } from './FoodAmountRow'
import { FoodNutrientFieldRows } from './FoodNutrientFieldRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodNutrientFieldsProps extends FoodDraftChange {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodNutrientFields({ draft, onChange }: FoodNutrientFieldsProps): ReactElement {
  const { t } = useApp()
  const { unit, isPerPortion, portion } = draft
  const bases = [
    { label: t('food.per', { v: '100 g' }), checked: !isPerPortion && unit === 'g', basis: { unit: 'g' } as const },
    { label: t('food.per', { v: '100 ml' }), checked: !isPerPortion && unit === 'ml', basis: { unit: 'ml' } as const },
    { label: t('food.perPortion'), checked: isPerPortion, basis: null },
  ]
  const pill = (
    <UiMenu
      label={t('food.basis')}
      look="value"
      items={bases.map(({ label, checked, basis }) => ({
        label,
        checked,
        onClick: () => onChange(basis ? { isPerPortion: false, ...basis } : { isPerPortion: true }),
      }))}
    >
      {bases.find(({ checked }) => checked)?.label}
      <UiIcon look="quiet" name="chevronDown" />
    </UiMenu>
  )
  return (
    <UiSection look="table" title={t('food.nutrition')} action={pill}>
      {isPerPortion && (
        <FoodAmountRow
          name="portion"
          label={t('food.portionWeight')}
          unit={unit}
          value={portion.size}
          onChange={(size) => onChange({ portion: { ...portion, size } })}
        />
      )}
      <FoodNutrientFieldRows codes={NUTRIENT_LABEL_CODES} {...{ draft, onChange }} />
    </UiSection>
  )
}
