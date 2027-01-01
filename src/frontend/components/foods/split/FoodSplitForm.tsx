import type { ReactElement } from 'react'
import { UiSheetFoot } from '@/frontend/components/ui'
import { FoodWherePills } from '@/frontend/components/foods/log/FoodWherePills'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodLog } from '@/frontend/hooks/foods/log/useFoodLog'
import { useFoodLines } from '@/frontend/hooks/foods/sheet/useFoodLines'
import { lineCalls, splitCall } from '@/frontend/services/foods/foodLogFood'
import type { FoodWhere } from '@/frontend/utils/foods/foodEntry'
import { isReady, linesFromRecipe } from '@/frontend/utils/foods/foodLines'
import type { RecipeFood } from '@/shared/schemas/foods/foods'
import { FoodLineList } from './FoodLineList'
import { FoodLinesTotal } from './FoodLinesTotal'
import { FoodFormBody } from '@/frontend/components/foods/sheet/FoodFormBody'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodSplitFormProps {
  food: RecipeFood
  at: FoodWhere
  onAt?: (at: FoodWhere) => void
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodSplitForm({ food, at, onAt, onClose }: FoodSplitFormProps): ReactElement {
  const { t } = useApp()
  const { label, isBusy, log } = useFoodLog(at, onClose)
  const list = useFoodLines(() => linesFromRecipe(food.recipe))
  const ready = list.lines.filter(isReady)

  async function add(): Promise<void> {
    await log(list.isChanged ? lineCalls(ready, at) : [splitCall(food.id, at)], food.name, {
      icon: food.icon,
      photo: food.imageUrl,
    })
  }

  return (
    <FoodFormBody>
      <FoodLineList list={list} date={at.date} />
      {onAt && <FoodWherePills at={at} onChange={onAt} />}
      <UiSheetFoot isSmall label={onAt ? t('food.log') : label} isOff={isBusy || !ready.length} onGo={add}>
        <FoodLinesTotal lines={ready} />
      </UiSheetFoot>
    </FoodFormBody>
  )
}
