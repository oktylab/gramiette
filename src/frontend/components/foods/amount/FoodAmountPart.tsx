import { useSuspenseQueries } from '@tanstack/react-query'
import { type ReactElement, useMemo } from 'react'
import type { Amount } from '@/shared/calculations/nutrients/amounts'
import type { NutritionBasis, Portion } from '@/shared/schemas/foods/food'
import { UiAmountStepper, UiIcon, UiMenu } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodAmountText } from '@/frontend/hooks/foods/amount/useFoodAmountText'
import { foodAmountChoices } from '@/frontend/utils/foods/foodAmountChoices'
import { convertAmount, linesFor, stepFor } from '@/frontend/utils/foods/foodAmountSteps'
import { formatUnitOptions } from '@/frontend/utils/format/formatUnitOptions'
import { FoodAmountChips } from './FoodAmountChips'
import { diaryQueries } from '@/frontend/queries/diaryQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodAmountPartProps {
  food: { foodId: string | null; last?: Portion | null }
  basis: NutritionBasis
  value: Amount
  onChange: (value: Amount) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodAmountPart({ food: { foodId, last }, basis, value, onChange }: FoodAmountPartProps): ReactElement {
  const { t, user } = useApp()
  const amountText = useFoodAmountText()
  const imperial = user.unitSystem === 'imperial'
  const { amount, unit } = value
  const units = useMemo(() => formatUnitOptions(basis, t, imperial), [basis, t, imperial])
  const [amounts] = useSuspenseQueries({ queries: (foodId ? [foodId] : []).map(diaryQueries.amounts) })
  const used = amounts?.data.items
  const choices = useMemo(
    () => foodAmountChoices(basis, { used: used ?? [], last, units: units.map((option) => option.value), imperial }),
    [basis, used, last, units, imperial],
  )
  const label = (units.find((option) => option.value === unit)?.label ?? t('food.portion')).replace(/^1\s+/, '')
  return (
    <div className="grid gap-12">
      <UiAmountStepper
        value={amount}
        onChange={(next) => onChange({ amount: next, unit })}
        step={stepFor(unit)}
        lines={linesFor(unit)}
        ariaLabel={t('food.amount')}
      >
        <UiMenu
          label={t('food.unit')}
          look="value"
          as={<button type="button" className="justify-self-center" />}
          items={units.map((option) => ({
            label: option.label,
            checked: option.value === unit,
            onClick: () =>
              onChange({
                unit: option.value,
                amount: convertAmount(basis, { amount, from: unit, to: option.value, imperial }),
              }),
          }))}
        >
          <span className="-me-cut truncate pe-cut">{label}</span>
          <UiIcon look="quiet" name="chevronDown" />
        </UiMenu>
      </UiAmountStepper>
      <FoodAmountChips
        options={choices.map((choice) => ({
          label: amountText(basis, choice.amount, choice.unit),
          isOn: choice.amount === amount && choice.unit === unit,
          onPick: () => onChange({ amount: choice.amount, unit: choice.unit }),
        }))}
      />
    </div>
  )
}
