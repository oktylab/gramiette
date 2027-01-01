import { useMutation } from '@tanstack/react-query'
import { FOOD_DRINK_WATER } from '@/frontend/config/foods/foodDrinks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { drinkEntry } from '@/frontend/utils/foods/foodEntry'
import { diaryMutations } from '@/frontend/queries/diaryMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useTodayWater(date: string): (ml: number) => void {
  const { t, fmt } = useApp()
  const { mutate: remove } = useMutation(diaryMutations.remove())
  const { mutate: add } = useMutation(diaryMutations.add())
  return (ml) =>
    add(drinkEntry(FOOD_DRINK_WATER, ml, date, t), {
      onSuccess: ({ item }) =>
        noticeToasts.show(t('today.added'), {
          about: `${t('drinks.kind.water')}, ${fmt.volume(ml)}`,
          food: { icon: 'water', photo: null },
          action: noticeUndo(t, () => remove(item)),
        }),
    })
}
