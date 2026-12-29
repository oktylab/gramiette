import { useSearchParams } from 'next/navigation'
import type { Where } from '@/components/food'
import { addDays, isDay } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { DAYS_AHEAD, localISO } from '@/page/format/days'
import { setQuery } from '@/page/gestures/pages/address'
import { mealAt } from '@/rules/meals/mealTimes'

// In the address, so Back and a reload keep them.
export function useWhere(): [at: Where, setAt: (at: Where) => void] {
  const { user } = useApp()
  const params = useSearchParams()
  const today = localISO()
  const date = params.get('date')
  const meal = params.get('meal')
  const isOpenDay = !!date && isDay(date) && date <= addDays(today, DAYS_AHEAD)
  const isMeal = !!meal && (meal === 'drinks' || user.settings.mealSlots.some(({ id }) => id === meal))
  const at = { date: isOpenDay ? date : today, meal: isMeal ? meal : mealAt(user.settings) }
  return [at, ({ date, meal }) => setQuery({ date, meal })]
}
