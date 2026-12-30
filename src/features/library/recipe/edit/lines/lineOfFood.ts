import { isForPrepared, type SheetFood } from '@/components/food'
import type { Portion } from '@/domain/food'
import type { T } from '@/i18n'
import { unitOptions } from '@/page/format/unitOptions'
import { defaultAmount } from '@/rules/foods/defaultAmount'
import type { DraftLine } from '@/features/library/recipe/edit/recipeDraft'
import { draftFood } from '@/features/library/recipe/edit/draftStart'

interface Chosen {
  imperial: boolean
  /** the line it takes the place of; its amount stays when this food can be measured the same way */
  instead?: DraftLine | undefined
  /** as it is mostly eaten */
  portion?: Portion | null
}

export function lineOfFood(food: SheetFood, { imperial, instead, portion }: Chosen, t: T): DraftLine {
  const { basis, brand, name, icon, imageUrl = null } = food
  const isKept = !!instead?.amount && unitOptions(basis, t, imperial).some(({ value }) => value === instead.unit)
  const { amount, unit } = isKept ? instead : (portion ?? defaultAmount(basis, imperial))
  const chosen = draftFood({ foodId: food.foodId, recipeId: food.recipeId ?? null, brand, icon, imageUrl, basis })
  return {
    key: instead?.key ?? crypto.randomUUID(),
    food: isForPrepared(food) ? { ...chosen, prepared: 'asks' } : chosen,
    name,
    amount,
    unit,
  }
}
