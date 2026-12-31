import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { addDays } from '@/shared/utils/days'
import { UiChoice, UiSheet, UiSheetFoot } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { TodayMeal } from '@/frontend/features/today/schemas/todayOpened'
import { diaryMutations } from '@/frontend/queries/diaryMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayCopyMealSheetProps {
  date: string
  meal: TodayMeal
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayCopyMealSheet({ date, meal, onClose }: TodayCopyMealSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const { mutate: remove } = useMutation(diaryMutations.removeAll())
  const { mutate: copy, isPending } = useMutation({
    ...diaryMutations.copy(meal.id, date),
    onSuccess: (ids) => {
      const action = noticeUndo(t, () => remove(ids))
      noticeToasts.show(t('today.copied'), { about: meal.name, icon: 'copy', action })
      onClose()
    },
  })
  const next = Array.from({ length: 7 }, (_, i) => addDays(date, i + 1))
  const days = next.filter((day) => day <= clockCalendar.localISO())
  const [picked, setPicked] = useState(days.slice(0, 1))
  const toggle = (day: string): void =>
    setPicked(picked.includes(day) ? picked.filter((other) => other !== day) : [...picked, day])

  return (
    <UiSheet isOpen onClose={onClose} title={t('today.meal.copyTo')}>
      <UiChoice
        look="chipsWrap"
        isMany
        options={days.map((day) => ({
          label: fmt.date(day, { weekday: 'short', day: 'numeric' }),
          isOn: picked.includes(day),
          onPick: () => toggle(day),
        }))}
      />
      <UiSheetFoot label={t('today.meal.copyGo')} isOff={isPending || !picked.length} onGo={() => copy(picked)} />
    </UiSheet>
  )
}
