import { DRINKS_SLOT } from '@/shared/config/settings/meals'
import { isDay } from '@/shared/utils/days'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useAppQuery } from '@/frontend/hooks/app/useAppQuery'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { FoodWhere } from '@/frontend/utils/foods/foodEntry'
import { mealAt } from '@/frontend/utils/foods/foodMealTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodPlaceAsked {
  date?: string | null
  meal?: string | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodPlace(asked?: FoodPlaceAsked | null): FoodWhere {
  const { user } = useApp()
  const query = useAppQuery()
  const { date, meal } = asked === undefined ? { date: query.get('date'), meal: query.get('meal') } : (asked ?? {})
  const today = clockCalendar.localISO()
  const isOpenDay = !!date && isDay(date) && date <= today
  const isMeal = !!meal && (meal === DRINKS_SLOT || user.settings.mealSlots.some(({ id }) => id === meal))
  return { date: isOpenDay ? date : today, meal: isMeal ? meal : mealAt(user.settings) }
}
