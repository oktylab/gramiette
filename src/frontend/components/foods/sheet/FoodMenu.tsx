import type { ReactElement } from 'react'
import type { Entry } from '@/shared/schemas/diary/diaryEntries'
import { UiMenu } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodMenu } from '@/frontend/hooks/foods/sheet/useFoodMenu'
import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import type { UiMenuItem } from '@/frontend/utils/ui/uiParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodMenuProps {
  food: FoodSheetFood
  entry?: Entry | undefined
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodMenu({ food, entry, onClose }: FoodMenuProps): ReactElement | null {
  const { t } = useApp()
  const { ownId, unpack, duplicate, remove, removeFood } = useFoodMenu(food, onClose)
  const recipeId = food.source === 'recipe' ? food.foodId : null
  const own: UiMenuItem[] = ownId
    ? [
        { label: t('common.edit'), icon: 'pencil', onClick: () => openPage(`/contribute?edit=${ownId}`) },
        !entry && { label: t('common.duplicate'), icon: 'copy', onClick: () => openPage(`/contribute?copy=${ownId}`) },
        !entry && { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => removeFood(ownId) },
      ]
    : []
  const logged: UiMenuItem[] = entry
    ? [
        !!recipeId && { label: t('food.unpack'), icon: 'list', onClick: () => unpack(entry) },
        { label: t('common.duplicate'), icon: 'copy', onClick: () => duplicate(entry) },
        'line',
        { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => remove(entry) },
      ]
    : []
  const recipe = !!recipeId && {
    label: t('food.openRecipe'),
    icon: 'bowl',
    onClick: () => openPage(`/recipes/${recipeId}`),
  }
  const items = [...own, recipe, ...logged]
  return items.some(Boolean) ? <UiMenu items={items} label={t('common.more')} /> : null
}
