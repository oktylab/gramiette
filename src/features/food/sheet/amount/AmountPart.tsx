'use client'
import { type ReactElement, useMemo } from 'react'
import type { SheetFood } from '@/components/food'
import { AmountStepper, Icon, Menu } from '@/components/ui'
import { habits } from '@/contracts/habits'
import type { Amount } from '@/features/food/amount'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { amountText } from '@/page/format/amountText'
import { unitOptions } from '@/page/format/unitOptions'
import { convertAmount } from '@/rules/foods/convertAmount'
import { linesFor } from '@/rules/foods/linesFor'
import { stepFor } from '@/rules/foods/stepFor'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import { amountChoices } from './amountChoices'

interface AmountPartProps {
  food: Pick<SheetFood, 'foodId' | 'last'>
  /** with the person's own portions in it */
  basis: NutritionBasis
  value: Amount
  onChange: (value: Amount) => void
}

export function AmountPart({ food: { foodId, last }, basis, value, onChange }: AmountPartProps): ReactElement {
  const { t, fmt, user } = useApp()
  const imperial = user.unitSystem === 'imperial'
  const { amount, unit } = value
  const units = useMemo(() => unitOptions(basis, t, imperial), [basis, t, imperial])
  const used = useAnswer(habits.amounts, foodId ? { params: { id: foodId } } : null).data?.items
  const choices = useMemo(
    () => amountChoices(basis, { used: used ?? [], last, units: units.map((option) => option.value), imperial }),
    [basis, used, last, units, imperial],
  )
  // The number stands above it, so "1 slice (30 g)" reads "slice (30 g)".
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
              {amountText(choice, basis, { t, num: fmt.num, imperial })}
            </button>
          )
        })}
      </div>
    </div>
  )
}
