import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { LETTERS } from '@/shared/config/foods/limits'
import { UiSheet, UiSheetFoot, UiTextField } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { TodayMeal } from '@/frontend/features/today/schemas/todayOpened'
import { foodMutations } from '@/frontend/queries/foodMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodaySaveMealSheetProps {
  meal: TodayMeal
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodaySaveMealSheet({ meal, onClose }: TodaySaveMealSheetProps): ReactElement {
  const { t } = useApp()
  const [name, setName] = useState('')

  const called = name.trim() || meal.name
  const { mutate: save, isPending } = useMutation({
    ...foodMutations.addEatenRecipe(),
    onSuccess: () => {
      noticeToasts.show(t('today.saved'), { about: called })
      onClose()
    },
  })

  return (
    <UiSheet isOpen onClose={onClose} title={t('today.meal.save')}>
      <UiTextField
        label={t('today.meal.name')}
        value={name}
        maxLength={LETTERS.recipeName}
        placeholder={meal.name}
        onChange={setName}
      />
      <UiSheetFoot
        label={t('today.meal.saveGo')}
        isOff={isPending}
        onGo={() => save({ name: called, entryIds: meal.entries.map(({ id }) => id) })}
      />
    </UiSheet>
  )
}
