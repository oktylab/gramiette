import { DRINKS_SLOT } from '@/domain/entries'
import { isDay } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { mealAt } from '@/rules/meals/mealTimes'
import type { Where } from './entry'

export function useWhereOf(date: string | null | undefined, meal: string | null | undefined): Where {
  const { user } = useApp()
  const today = localISO()
  const isOpenDay = !!date && isDay(date) && date <= today
  const isMeal = !!meal && (meal === DRINKS_SLOT || user.settings.mealSlots.some(({ id }) => id === meal))
  return { date: isOpenDay ? date : today, meal: isMeal ? meal : mealAt(user.settings) }
}
