'use client'
import { type ReactElement, useMemo } from 'react'
import type { SheetFood } from '@/components/food/item/sheetFood'
import { AmountStepper, Icon, Menu } from '@/components/ui'
import { habits } from '@/contracts/habits'
import type { NutritionBasis } from '@/domain/food'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { unitOptions } from '@/page/format/unitOptions'
import { convertAmount, linesFor, stepFor } from '@/rules/foods/amountChoices'
import type { Amount } from '@/rules/nutrients/amounts'
import { amountChoices } from './amountChoices'
import { useAmountText } from './useAmountText'

interface AmountPartProps {
  food: Pick<SheetFood, 'foodId' | 'last'>
  basis: NutritionBasis
  value: Amount
  onChange: (value: Amount) => void
}

export function AmountPart({ food: { foodId, last }, basis, value, onChange }: AmountPartProps): ReactElement {
  const { t, user } = useApp()
  const amountText = useAmountText()
  const imperial = user.unitSystem === 'imperial'
  const { amount, unit } = value
  const units = useMemo(() => unitOptions(basis, t, imperial), [basis, t, imperial])
  const used = useData(habits.amounts, foodId ? { params: { id: foodId } } : null)?.items
  const choices = useMemo(
    () => amountChoices(basis, { used: used ?? [], last, units: units.map((option) => option.value), imperial }),
    [basis, used, last, units, imperial],
  )
  const label = (units.find((option) => option.value === unit)?.label ?? t('food.portion')).replace(/^1\s+/, '')

  return (
    <div className="grid gap-3">
      <AmountStepper
        value={amount}
        onChange={(next) => onChange({ amount: next, unit })}
        step={stepFor(unit)}
        lines={linesFor(unit)}
        ariaLabel={t('food.amount')}
      >
        <Menu
          label={t('food.unit')}
          className="val"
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
          <span className="truncate">{label}</span>
          <Icon name="chevronDown" />
        </Menu>
      </AmountStepper>
      <div className="chips famt-c" role="group" aria-label={t('food.amounts')}>
        {choices.map((choice) => {
          const isChosen = choice.amount === amount && choice.unit === unit
          return (
            <button
              key={choice.amount + choice.unit}
              type="button"
              className={isChosen ? 'chip on' : 'chip'}
              aria-pressed={isChosen}
              onClick={() => onChange({ amount: choice.amount, unit: choice.unit })}
            >
              {amountText(basis, choice.amount, choice.unit)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
