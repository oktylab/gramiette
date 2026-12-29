import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { usualStarts } from '@/rules/meals/mealTimes'
import { type MealSlot, type MealSlots, movedMeal, withMeal } from './mealSlots'

interface MealActions {
  rename: (name: string) => void
  setStart: (time: string) => void
  /** with the name as it is typed: two changes at once would undo each other */
  move: (by: -1 | 1, name: string) => void
  remove: () => Promise<void>
}

export function useMeal({ id, name }: MealSlot): MealActions {
  const { t, user } = useApp()
  const save = usePrefs()
  const { mealSlots } = user.settings
  const put = (slots: MealSlots): Promise<boolean> => save({ settings: { mealSlots: slots } })

  async function remove(): Promise<void> {
    if (!(await put(mealSlots.filter((slot) => slot.id !== id)))) return
    toast(t('common.removed'), { about: name, icon: 'trash', action: undoAction(t, () => void put(mealSlots)) })
  }

  return {
    rename: (next) => void put(withMeal(mealSlots, id, { name: next })),
    // the usual hour is not kept, so it can move with the start of the day
    setStart: (time) =>
      void put(withMeal(mealSlots, id, { from: time === usualStarts(user.settings)[id] ? undefined : time })),
    move: (by, next) => void put(movedMeal(withMeal(mealSlots, id, { name: next }), id, by)),
    remove,
  }
}
