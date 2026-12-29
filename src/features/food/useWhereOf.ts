import type { Where } from '@/components/food'
import { isDay } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { mealAt } from '@/rules/meals/mealTimes'

// The day and the meal that were asked for, or today and the meal of this hour where they cannot be.
export function useWhereOf(date: string | null | undefined, meal: string | null | undefined): Where {
  const { user } = useApp()
  const today = localISO()
  const isOpenDay = !!date && isDay(date) && date <= today
  const isMeal = !!meal && (meal === 'drinks' || user.settings.mealSlots.some(({ id }) => id === meal))
  return { date: isOpenDay ? date : today, meal: isMeal ? meal : mealAt(user.settings) }
}
