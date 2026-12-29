import { type Dispatch, type SetStateAction, useMemo, useState } from 'react'
import { type SheetFood, useOwnPortions } from '@/components/food'
import type { Entry } from '@/contracts/diaryEntries'
import { type Amount, nutritionOf } from '@/features/food/amount'
import { useApp } from '@/page/app/useApp'
import { unitOptions } from '@/page/format/unitOptions'
import { defaultAmount } from '@/rules/foods/defaultAmount'
import type { PortionNutrition } from '@/rules/nutrients/nutrientsFor'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import { useWhole } from './useWhole'

export interface FoodAmount {
  food: SheetFood
  setFood: Dispatch<SetStateAction<SheetFood>>
  /** with the person's own portions in it */
  basis: NutritionBasis
  amount: Amount
  setAmount: Dispatch<SetStateAction<Amount>>
  result: PortionNutrition | null
}

// The food and how much of it. It starts at the amount of the entry, of the last time, or a typical one.
export function useFoodAmount(given: SheetFood, entry: Entry | undefined): FoodAmount {
  const { t, user } = useApp()
  const imperial = user.unitSystem === 'imperial'
  const own = useOwnPortions()
  const [food, setFood] = useState(given)
  const basis = useMemo(() => own.join(food.foodId, food.basis), [own, food])

  // One's own portion is right even before the list of them has loaded.
  const fits = (unit: string, measured: NutritionBasis): boolean =>
    unit.startsWith('serving:u-') || unitOptions(measured, t, imperial).some(({ value }) => value === unit)

  const [amount, setAmount] = useState<Amount>(() => {
    if (entry) return { amount: entry.amount, unit: entry.unit }
    const last = own.still(food.last)
    return last && fits(last.unit, basis) ? last : defaultAmount(food.basis, imperial)
  })
  useWhole(food, (whole) => {
    if (entry) return
    setFood({ ...whole, last: food.last })
    // The label may count in ml what the search had in g.
    if (!fits(amount.unit, whole.basis)) setAmount(defaultAmount(whole.basis, imperial))
  })
  const result = useMemo(() => nutritionOf(basis, amount), [basis, amount])

  return { food, setFood, basis, amount, setAmount, result }
}
