import type { StoredLayout } from '@/config/cardLayout'
import { type TodayCard, todayLayout } from '@/config/todayLayout'

// What stays in the main column when there are two.
const MAIN: readonly TodayCard[] = ['week', 'overview', 'activities', 'meals']

export function columnsOf(layout: StoredLayout, isWide: boolean): TodayCard[][] {
  const { shown } = todayLayout(layout)
  if (!isWide) return [shown]
  return [shown.filter((id) => MAIN.includes(id)), shown.filter((id) => !MAIN.includes(id))]
}
