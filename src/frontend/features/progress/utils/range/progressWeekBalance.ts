import type { DayStatus } from '@/shared/enums/days'
import { weekOf, type WeekStart } from '@/shared/utils/weeks'
import { sum } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ProgressBalanceDay {
  date: string
  logged: boolean
  incomplete: boolean
  energy: number | undefined
  target: number | null | undefined
  status?: DayStatus | null | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function progressWeekBalance(
  days: ProgressBalanceDay[],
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
function isWhole({ status, logged, incomplete, energy }: ProgressBalanceDay, least: number): boolean {
  if (status === 'fast') return true
  if (energy === undefined) return false
  return status ? status === 'complete' : logged && !incomplete && energy >= least
}
