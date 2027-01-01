import { startTransition } from 'react'
import type { Amount } from '@/shared/calculations/nutrients/amounts'
import { useApp } from '@/frontend/hooks/app/useApp'
import { type FoodWeighing, useFoodWeighed } from '@/frontend/hooks/foods/amount/useFoodWeighed'
import { useFoodOwnPortions } from '@/frontend/hooks/foods/amount/useFoodOwnPortions'
import type { FoodLine } from '@/frontend/utils/foods/foodLines'
import { withOwnPortions } from '@/frontend/utils/foods/foodOwnPortions'
import { defaultAmount } from '@/frontend/utils/foods/foodPortions'
import { isForPrepared, type FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { formatUnitOptions } from '@/frontend/utils/format/formatUnitOptions'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LineFood extends FoodWeighing {
  replaceWith: (food: FoodSheetFood) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodLineFood(line: FoodLine, onChange: (change: Partial<FoodLine>) => void): LineFood {
  const { t, user } = useApp()
  const own = useFoodOwnPortions()
  const { food, prepared } = line
  const weighing = useFoodWeighed(food?.basis, prepared, (next) => onChange({ prepared: next }))
  const imperial = user.unitSystem === 'imperial'

  function amountFor({ basis }: FoodSheetFood): Amount {
    const { amount, unit } = line.amount
    const isShared =
      !unit.startsWith('serving') && formatUnitOptions(basis, t, imperial).some(({ value }) => value === unit)
    return amount && isShared ? line.amount : defaultAmount(basis, imperial)
  }

  function replaceWith(other: FoodSheetFood): void {
    startTransition(() => {
      weighing.reset()
      onChange({
        food: { ...other, basis: withOwnPortions(other.basis, other.foodId, own) },
        amount: amountFor(other),
        prepared: isForPrepared(other) ? 'asks' : undefined,
      })
    })
  }

  return { ...weighing, replaceWith }
}
