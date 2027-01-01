import { useMutation } from '@tanstack/react-query'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { foodAdding } from '@/frontend/services/foods/FoodAdding'
import type { FoodLogCall } from '@/frontend/services/foods/foodLogFood'
import { goHome } from '@/frontend/services/navigation/navigationGoBack'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import type { FoodWhere } from '@/frontend/utils/foods/foodEntry'
import { formatMealName } from '@/frontend/utils/format/formatMealName'
import { isTask } from '@/frontend/utils/gestures/gestureTabs'
import { useFoodAdding } from './useFoodAdding'
import { diaryMutations } from '@/frontend/queries/diaryMutations'
import { type NoticeFood, noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodLogging {
  label: string
  isBusy: boolean
  log: (calls: FoodLogCall[], about: string, food?: NoticeFood) => Promise<boolean>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodLog({ date, meal }: FoodWhere, onDone?: () => void): FoodLogging {
  const { t, user } = useApp()
  const isAdding = useFoodAdding() !== null
  const isEnd = isTask(useAppPath()) || isAdding
  const name = formatMealName(user, meal, t)
  const { mutate: remove } = useMutation(diaryMutations.removeAll())
  const { mutateAsync, isPending } = useMutation({
    ...diaryMutations.log(),
    onMutate: () => phoneHaptics.feel(),
    onError: () => phoneHaptics.feel('failed'),
    onSuccess: (ids, { about, food }) => {
      noticeToasts.show(t('food.addedTo', { meal: name }), { about, food, action: noticeUndo(t, () => remove(ids)) })
      if (!isEnd) return onDone?.()
      foodAdding.close()
      goHome(date)
    },
  })
  return {
    label: t('food.logTo', { meal: name }),
    isBusy: isPending,
    log: (calls, about, food) =>
      mutateAsync({ calls, about, food }).then(
        () => true,
        () => false,
      ),
  }
}
