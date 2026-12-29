import type { UserSettings } from '@/config/settings/app'
import { usePhoneReminders } from '@/features/you/reminders/usePhoneReminders'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { type MealDraft, withDraft } from './mealDraft'
import { movedMeal } from './mealSlots'

interface MealActions {
  /** asks the phone when its first reminder is switched on */
  keep: (draft: MealDraft) => void
  move: (draft: MealDraft, by: -1 | 1) => void
  remove: (draft: MealDraft) => Promise<void>
}

export function useMeals(): MealActions {
  const { t, user } = useApp()
  const { settings } = user
  const save = usePrefs()
  const { toggle } = usePhoneReminders()
  const put = (mealSlots: UserSettings['mealSlots']): Promise<boolean> => save({ settings: { mealSlots } })

  function keep(draft: MealDraft): void {
    const wasOn = settings.mealReminders[draft.id]?.enabled ?? false
    toggle(draft.reminder.enabled && !wasOn, withDraft(settings, draft))
  }

  // in one change with what was typed: two at once would undo each other
  function move(draft: MealDraft, by: -1 | 1): void {
    const { mealSlots, mealReminders } = withDraft(settings, draft)
    void save({ settings: { mealSlots: movedMeal(mealSlots, draft.id, by), mealReminders } })
  }

  async function remove({ id, name }: MealDraft): Promise<void> {
    const { mealSlots } = settings
    if (!(await put(mealSlots.filter((slot) => slot.id !== id)))) return
    toast(t('common.removed'), { about: name, icon: 'trash', action: undoAction(t, () => void put(mealSlots)) })
  }

  return { keep, move, remove }
}
