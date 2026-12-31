import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import type { FoodCheck } from '@/shared/schemas/foods/foodUpdates'
import { UiRow } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { type FoodSheetFood, sheetFoodFromFood } from '@/frontend/utils/foods/foodSheetFood'
import { FoodChangesSheet } from './FoodChangesSheet'
import { foodMutations } from '@/frontend/queries/foodMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodCheckUpdatesProps {
  foodId: string
  onUpdated: (food: FoodSheetFood) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodCheckUpdates({ foodId, onUpdated }: FoodCheckUpdatesProps): ReactElement {
  const { t } = useApp()
  const [changes, setChanges] = useState<FoodCheck['changes'] | null>(null)
  const { mutate: check, isPending: isChecking } = useMutation({
    ...foodMutations.checkUpdate(),
    onSuccess: (found) => {
      if (found.status === 'same') noticeToasts.show(t('food.upToDate'))
      else if (found.status === 'gone') noticeToasts.show(t('food.gone'))
      else setChanges(found.changes)
    },
  })
  const { mutate: update, isPending: isUpdating } = useMutation({
    ...foodMutations.update(),
    onSuccess: ({ item }) => {
      setChanges(null)
      onUpdated(sheetFoodFromFood(item))
      noticeToasts.show(t('food.updated'))
    },
  })

  return (
    <>
      <UiRow
        title={t(isChecking ? 'food.checking' : 'food.check')}
        onClick={isChecking || isUpdating ? undefined : () => check(foodId)}
      />
      <FoodChangesSheet
        changes={changes}
        isBusy={isUpdating}
        onPick={() => update(foodId)}
        onClose={() => setChanges(null)}
      />
    </>
  )
}
