import type { DayStatus } from '@/domain/dayInfo'
import { weekOf, type WeekStart } from '@/domain/days'
import { sum } from '@/domain/numbers'

export interface BalanceDay {
  date: string
  logged: boolean
  incomplete: boolean
  energy?: number
  target?: number | null
  status?: DayStatus | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weekBalance(
  days: BalanceDay[],
  today: string,
  start: WeekStart,
  lowDayShare: number,
): { kcal: number; days: number } | null {
  const firstDay = weekOf(today, start)
  const over = days
    .filter(({ date }) => date >= firstDay && date < today)
    .flatMap((day) => (day.target && isWhole(day, lowDayShare * day.target) ? [(day.energy ?? 0) - day.target] : []))
  return over.length < 2 ? null : { kcal: Math.round(sum(over)), days: over.length }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isWhole({ status, logged, incomplete, energy }: BalanceDay, least: number): boolean {
  if (status === 'fast') return true
  if (energy === undefined) return false
  return status ? status === 'complete' : logged && !incomplete && energy >= least
}
