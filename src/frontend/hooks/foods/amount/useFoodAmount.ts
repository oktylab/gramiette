import { type Dispatch, type SetStateAction, useMemo, useState } from 'react'
import { isOwnPortion } from '@/shared/calculations/foods/measure'
import { type Amount, type PortionNutrition, tryNutrients } from '@/shared/calculations/nutrients/amounts'
import type { Entry } from '@/shared/schemas/diary/diaryEntries'
import type { NutritionBasis } from '@/shared/schemas/foods/food'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodWhole } from '@/frontend/hooks/foods/item/useFoodWhole'
import { portionStillThere, withOwnPortions } from '@/frontend/utils/foods/foodOwnPortions'
import { defaultAmount } from '@/frontend/utils/foods/foodPortions'
import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { formatUnitOptions } from '@/frontend/utils/format/formatUnitOptions'
import { useFoodOwnPortions } from './useFoodOwnPortions'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodAmount {
  food: FoodSheetFood
  setFood: Dispatch<SetStateAction<FoodSheetFood>>
  basis: NutritionBasis
  amount: Amount
  setAmount: Dispatch<SetStateAction<Amount>>
  result: PortionNutrition | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodAmount(given: FoodSheetFood, entry: Entry | undefined): FoodAmount {
  const { t, user } = useApp()
  const imperial = user.unitSystem === 'imperial'
  const own = useFoodOwnPortions()
  const [food, setFood] = useState(given)
  const basis = useMemo(() => withOwnPortions(food.basis, food.foodId, own), [own, food])
  const fits = (unit: string, measured: NutritionBasis): boolean =>
    isOwnPortion(unit) || formatUnitOptions(measured, t, imperial).some(({ value }) => value === unit)
  const [amount, setAmount] = useState<Amount>(() => {
    if (entry) return { amount: entry.amount, unit: entry.unit }
    const last = portionStillThere(food.last, own)
    return last && fits(last.unit, basis) ? last : defaultAmount(food.basis, imperial)
  })
  useFoodWhole(food, (whole) => {
    if (entry) return
    setFood({ ...whole, last: food.last ?? null })
    if (!fits(amount.unit, whole.basis)) setAmount(defaultAmount(whole.basis, imperial))
  })
  const result = useMemo(() => tryNutrients(basis, amount), [basis, amount])
  return { food, setFood, basis, amount, setAmount, result }
}
