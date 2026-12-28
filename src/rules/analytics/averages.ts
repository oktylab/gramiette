import { mean } from '@/domain/numbers'
import type { NutrientMap } from '@/domain/nutrients'
import { eatenOf } from './eatenOf'
import { type HistoryDay, TRACKED } from './historyDay'

export interface Average {
  period: string
  days: number
  loggedDays: number
  incompleteDays: number
  average: NutrientMap
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Over the logged days only: a day without an entry was not a day without food.
export function averagesBy(periodOf: (date: string) => string, days: HistoryDay[]): Average[] {
  return [...Map.groupBy(days, ({ date }) => periodOf(date))].map(([period, inPeriod]) => {
    const logged = inPeriod.filter((day) => day.logged)
    return {
      period,
      days: inPeriod.length,
      loggedDays: logged.length,
      incompleteDays: logged.filter(({ incomplete }) => incomplete).length,
      average: averageOf(logged),
    }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function averageOf(days: HistoryDay[]): NutrientMap {
  const average: NutrientMap = {}
  for (const code of TRACKED) {
    const known = days.map((day) => eatenOf(day, code)).filter((value) => value !== undefined)
    if (known.length) average[code] = mean(known)
  }
  return average
}
