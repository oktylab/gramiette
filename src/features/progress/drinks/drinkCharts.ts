import { VOLUME_UNITS } from '@/domain/units'
import type { AmountDay } from '@/features/progress/amountColumns'
import type { HistoryDay } from '@/features/progress/data/useHistory'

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
// Only what somebody drank of: an empty chart says nothing.
export function drinkCharts(days: HistoryDay[], unitSystem: 'metric' | 'imperial'): DrinkChart[] {
  const charts: DrinkChart[] = [
    waterChart(days, unitSystem),
    { id: 'caffeine', unit: 'mg', digits: 0, days: days.map((day) => amountOn(day, 'caffeine')) },
    { id: 'alcohol', unit: 'g', digits: 0, days: days.map((day) => amountOn(day, 'alcohol')) },
  ]
  return charts.filter((chart) => chart.days.some(({ value }) => !!value))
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
function amountOn({ date, logged, food }: HistoryDay, code: 'caffeine' | 'alcohol'): AmountDay {
  return { date, value: logged ? (food[code] ?? 0) : null }
}
