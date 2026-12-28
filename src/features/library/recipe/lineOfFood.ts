import { isForPrepared, type SheetFood } from '@/components/food'
import type { T } from '@/i18n'
import { unitOptions } from '@/page/format/unitOptions'
import { defaultAmount } from '@/rules/foods/defaultAmount'
import type { DraftLine } from './recipeDraft'
import { draftFood } from './draftStart'

interface Chosen {
  imperial: boolean
  /** the line it takes the place of; its amount stays when this food can be measured the same way */
  instead?: DraftLine | undefined
}

export function lineOfFood(food: SheetFood, { imperial, instead }: Chosen, t: T): DraftLine {
  const { basis, brand, name } = food
  const isKept = !!instead?.amount && unitOptions(basis, t, imperial).some(({ value }) => value === instead.unit)
  const { amount, unit } = isKept ? instead : defaultAmount(basis, imperial)
  const chosen = draftFood({ foodId: food.foodId, recipeId: food.recipeId ?? null, brand, basis })
  return {
    key: instead?.key ?? crypto.randomUUID(),
    food: chosen && isForPrepared(food) ? { ...chosen, prepared: 'asks' } : chosen,
    name,
    amount,
    unit,
  }
}
