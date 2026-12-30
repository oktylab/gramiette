import { type Dispatch, type SetStateAction, useEffect, useMemo, useRef, useState } from 'react'
import { type SheetFood, sheetFoodFromFood } from '@/components/food/item/sheetFood'
import { useOwnPortions } from '@/components/food/item/useOwnPortions'
import type { Entry } from '@/contracts/diaryEntries'
import { foods } from '@/contracts/foods'
import { foodUpdates } from '@/contracts/foodUpdates'
import type { NutritionBasis } from '@/domain/food'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { useApp } from '@/page/app/useApp'
import { unitOptions } from '@/page/format/unitOptions'
import { defaultAmount } from '@/rules/foods/portions'
import { type Amount, type PortionNutrition, tryNutrients } from '@/rules/nutrients/amounts'

export interface FoodAmount {
  food: SheetFood
  setFood: Dispatch<SetStateAction<SheetFood>>
  basis: NutritionBasis
  amount: Amount
  setAmount: Dispatch<SetStateAction<Amount>>
  result: PortionNutrition | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodAmount(given: SheetFood, entry: Entry | undefined): FoodAmount {
  const { t, user } = useApp()
  const imperial = user.unitSystem === 'imperial'
  const own = useOwnPortions()
  const [food, setFood] = useState(given)
  const basis = useMemo(() => own.join(food.foodId, food.basis), [own, food])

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
    if (!fits(amount.unit, whole.basis)) setAmount(defaultAmount(whole.basis, imperial))
  })
  const result = useMemo(() => tryNutrients(basis, amount), [basis, amount])

  return { food, setFood, basis, amount, setAmount, result }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useWhole(food: SheetFood, onWhole: (food: SheetFood) => void): void {
  const latest = useRef(onWhole)
  useEffect(() => {
    latest.current = onWhole
  })
  const id = food.qualityFlags?.includes('partial') ? food.foodId : null
  useEffect(() => {
    if (!id) return
    let isHere = true
    ask(foodUpdates.save, { params: { id } }).then(
      ({ food: whole }) => {
        invalidate(foods)
        if (isHere) latest.current(sheetFoodFromFood(whole))
      },
      () => undefined,
    )
    return () => {
      isHere = false
    }
  }, [id])
}
