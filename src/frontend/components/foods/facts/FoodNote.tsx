import type { ReactElement } from 'react'
import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { canCopy, noteOf } from '@/frontend/utils/foods/foodFacts'
import { FoodHint } from './FoodHint'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodNoteProps {
  food: FoodSheetFood
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodNote({ food }: FoodNoteProps): ReactElement | null {
  const { t } = useApp()
  const note = noteOf(food)
  if (!note) return null
  return (
    <FoodHint role="note" text={t(note)}>
      {canCopy(food) && (
        <UiButton size="small" href={`/contribute?copy=${food.foodId}`}>
          {t('food.note.fix')}
        </UiButton>
      )}
    </FoodHint>
  )
}
