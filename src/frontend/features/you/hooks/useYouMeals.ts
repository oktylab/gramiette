import type { UserSettings } from '@/shared/config/settings/app'
import { useYouPhoneReminders } from '@/frontend/features/you/hooks/useYouPhoneReminders'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'
import { useApp } from '@/frontend/hooks/app/useApp'
import { bandsOf, type YouMealBand, slotsOf } from '@/frontend/features/you/utils/meals/youMealBand'
import { type YouMealDraft, withDraft } from '@/frontend/features/you/utils/meals/youMealDraft'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface MealActions {
  keep: (draft: YouMealDraft, bands: YouMealBand[]) => void
  arrange: (bands: YouMealBand[]) => Promise<boolean>
  remove: (draft: YouMealDraft) => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouMeals(): MealActions {
  const { t, user } = useApp()
  const { settings } = user
  const { mutateAsync: change } = useProfileChange()
  const { toggle } = useYouPhoneReminders()
  const put = (mealSlots: UserSettings['mealSlots']): Promise<boolean> =>
    change({ settings: { mealSlots } }).then(
      () => true,
      () => false,
    )

  const { dayStartHour } = settings
  const arrange = (bands: YouMealBand[]): Promise<boolean> => put(slotsOf(bands, settings))

  function keep(draft: YouMealDraft, bands: YouMealBand[]): void {
    const wasOn = settings.mealReminders[draft.id]?.enabled ?? false
    const { mealSlots, mealReminders } = withDraft(settings, draft)
    toggle(draft.reminder.enabled && !wasOn, {
      mealSlots: slotsOf(bands, { mealSlots, dayStartHour }),
      mealReminders,
    })
  }

  async function remove({ id, name }: YouMealDraft): Promise<void> {
    const { mealSlots } = settings
    const bands = bandsOf(settings).filter((band) => band.id !== id)
    const others = mealSlots.filter((slot) => slot.id !== id)
    if (!(await put(slotsOf(bands, { mealSlots: others, dayStartHour })))) return
    noticeToasts.show(t('common.removed'), {
      about: name,
      icon: 'trash',
      action: noticeUndo(t, () => void put(mealSlots)),
    })
  }

  return { keep, arrange, remove }
}
