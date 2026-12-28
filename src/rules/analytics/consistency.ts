import { mean } from '@/domain/numbers'
import type { HistoryDay } from './historyDay'

export interface Consistency {
  days: number
  loggedDays: number
  share: number
  averageMealsPerLoggedDay: number
  currentStreak: number
  incompleteDays: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function consistency(days: HistoryDay[]): Consistency {
  const logged = days.filter((day) => day.logged)
  const { length: loggedDays } = logged
  return {
    days: days.length,
    loggedDays,
    share: loggedDays && loggedDays / days.length,
    averageMealsPerLoggedDay: loggedDays && mean(logged.map(({ meals }) => meals)),
    currentStreak: streak(days),
    incompleteDays: logged.filter(({ incomplete }) => incomplete).length,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Days in a row up to the last one. That is usually today: as long as nothing is logged, it is open and breaks no streak.
function streak(days: HistoryDay[]): number {
  const backwards = days.map(({ logged }) => logged).reverse()
  if (!backwards[0]) backwards.shift()
  const gap = backwards.indexOf(false)
  return gap < 0 ? backwards.length : gap
}
