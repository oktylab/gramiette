import type { UserSettings } from '@/config/settings/app'
import { usePhoneReminders } from '@/features/you/reminders/usePhoneReminders'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { type MealDraft, withDraft } from './mealDraft'
import { bandsOf, type MealBand, slotsOf } from './mealBands'

interface MealActions {
  /** asks the phone when its first reminder is switched on */
  keep: (draft: MealDraft, bands: MealBand[]) => void
  /** the same meals at other hours */
  arrange: (bands: MealBand[]) => Promise<boolean>
  remove: (draft: MealDraft) => Promise<void>
}

export function useMeals(): MealActions {
  const { t, user } = useApp()
  const { settings } = user
  const save = usePrefs()
  const { toggle } = usePhoneReminders()
  const put = (mealSlots: UserSettings['mealSlots']): Promise<boolean> => save({ settings: { mealSlots } })

  const { dayStartHour } = settings
  const arrange = (bands: MealBand[]): Promise<boolean> => put(slotsOf(bands, settings))

  function keep(draft: MealDraft, bands: MealBand[]): void {
    const wasOn = settings.mealReminders[draft.id]?.enabled ?? false
    const { mealSlots, mealReminders } = withDraft(settings, draft)
    toggle(draft.reminder.enabled && !wasOn, {
      mealSlots: slotsOf(bands, { mealSlots, dayStartHour }),
      mealReminders,
    })
  }

  async function remove({ id, name }: MealDraft): Promise<void> {
    const { mealSlots } = settings
    // the one before it goes on to where this one ended
    const bands = bandsOf(settings).filter((band) => band.id !== id)
    const others = mealSlots.filter((slot) => slot.id !== id)
    if (!(await put(slotsOf(bands, { mealSlots: others, dayStartHour })))) return
    toast(t('common.removed'), { about: name, icon: 'trash', action: undoAction(t, () => void put(mealSlots)) })
  }

  return { keep, arrange, remove }
}
