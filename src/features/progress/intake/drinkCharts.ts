import { VOLUME_UNITS } from '@/domain/units'
import type { AmountDay } from '@/features/progress/amountColumns'
import type { HistoryDay } from '@/features/progress/useHistory'

type DrinkId = 'water' | 'caffeine' | 'alcohol'

export interface DrinkChart {
  id: DrinkId
  unit: string
  /** decimals of the average */
  digits: number
  days: AmountDay[]
  goal?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A drink nobody ever logged is left out.
export function drinkCharts(days: HistoryDay[], unitSystem: 'metric' | 'imperial'): DrinkChart[] {
  const charts: DrinkChart[] = [
    waterChart(days, unitSystem),
    { id: 'caffeine', unit: 'mg', digits: 0, days: days.map((day) => foodAndSupplements(day, 'caffeine')) },
    { id: 'alcohol', unit: 'g', digits: 0, days: days.map((day) => foodAndSupplements(day, 'alcohol')) },
  ]
  return charts.filter((chart) => chart.days.some((day) => (day.value ?? 0) > 0))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function waterChart(days: HistoryDay[], unitSystem: 'metric' | 'imperial'): DrinkChart {
  const isImperial = unitSystem === 'imperial'
  const mlPerUnit = isImperial ? VOLUME_UNITS.fl_oz : VOLUME_UNITS.l
  const goalMl = days.findLast((day) => day.targets?.water)?.targets?.water
  return {
    id: 'water',
    unit: isImperial ? 'fl oz' : 'l',
    digits: isImperial ? 0 : 1,
    days: days.map(({ date, logged, water }) => ({ date, value: logged ? water / mlPerUnit : null })),
    goal: goalMl && goalMl / mlPerUnit,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function foodAndSupplements(day: HistoryDay, code: 'caffeine' | 'alcohol'): AmountDay {
  const fromSupplements = day.supplements[code]
  if (!day.logged && !fromSupplements) return { date: day.date, value: null }
  return { date: day.date, value: (day.food[code] ?? 0) + (fromSupplements ?? 0) }
}
