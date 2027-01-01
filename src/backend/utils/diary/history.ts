import { HISTORY_NUTRIENTS } from '@/backend/config/diary/history'
import type { HistoryAverage, HistoryConsistency, HistoryDay } from '@/shared/schemas/diary/history'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import { DRINKS_SLOT } from '@/shared/config/settings/meals'
import { mean, sum } from '@/shared/utils/numbers'
import { NUTRIENT_CODES } from '@/shared/enums/nutrients'
import type { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { waterMl } from '@/backend/utils/diary/water'
import { sumNutrients } from '@/shared/calculations/nutrients/amounts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Drink = Parameters<typeof waterMl>[0]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface HistoryEntry extends Drink {
  date: string
  flags: NutrientFlags
  estimated: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function averagesBy(periodOf: (date: string) => string, days: HistoryDay[]): HistoryAverage[] {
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
export function consistency(days: HistoryDay[]): HistoryConsistency {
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
export function historyDay(date: string, entries: HistoryEntry[], targets: MacroTargets | null): HistoryDay {
  const food = sumNutrients(entries)
  const logged = entries.length > 0
  const partial = NUTRIENT_CODES.filter((code) => HISTORY_NUTRIENTS.includes(code) && food.flags[code] === 'partial')
  const meals = entries.filter(({ mealSlot }) => mealSlot !== DRINKS_SLOT).map(({ mealSlot }) => mealSlot)
  return {
    date,
    logged,
    entries: entries.length,
    meals: new Set(meals).size,
    water: Math.round(sum(entries.map(waterMl))),
    food: tracked(food.totals),
    mealProtein: proteinByMeal(entries),
    partial,
    incomplete: logged && (food.totals.energy === undefined || partial.includes('energy')),
    estimatedShare: logged ? entries.filter(({ estimated }) => estimated).length / entries.length : 0,
    targets,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function averageOf(days: HistoryDay[]): NutrientMap {
  const average: NutrientMap = {}
  for (const code of HISTORY_NUTRIENTS) {
    const known = days.map(({ food }) => food[code]).filter((value) => value !== undefined)
    if (known.length) average[code] = mean(known)
  }
  return average
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function streak(days: HistoryDay[]): number {
  const backwards = days.map(({ logged }) => logged).reverse()
  if (!backwards[0]) backwards.shift()
  const gap = backwards.indexOf(false)
  return gap < 0 ? backwards.length : gap
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tracked(nutrients: NutrientMap): NutrientMap {
  const out: NutrientMap = {}
  for (const code of HISTORY_NUTRIENTS) if (nutrients[code] !== undefined) out[code] = nutrients[code]
  return out
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function proteinByMeal(entries: HistoryEntry[]): number[] {
  const meals = new Map<string, number>()
  for (const { mealSlot, nutrients } of entries)
    if (nutrients.protein !== undefined) meals.set(mealSlot, (meals.get(mealSlot) ?? 0) + nutrients.protein)
  return [...meals.values()]
}
