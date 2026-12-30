import { DRINKS_SLOT } from '@/domain/entries'
import { mean, sum } from '@/domain/numbers'
import { NUTRIENT_CODES, type NutrientCode, type NutrientFlags, type NutrientMap } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'
import { waterMl } from '@/rules/meals/water'
import { sumNutrients } from '@/rules/nutrients/amounts'

const TRACKED: NutrientCode[] = [
  'energy',
  'protein',
  'carbohydrate',
  'fat',
  'fibre',
  'sugars',
  'saturated_fat',
  'sodium',
  'potassium',
  'calcium',
  'magnesium',
  'iron',
  'zinc',
  'vitamin_c',
  'vitamin_d',
  'vitamin_b12',
  'caffeine',
  'alcohol',
]

interface Average {
  period: string
  days: number
  loggedDays: number
  incompleteDays: number
  average: NutrientMap
}

interface Consistency {
  days: number
  loggedDays: number
  share: number
  averageMealsPerLoggedDay: number
  currentStreak: number
  incompleteDays: number
}

type Drink = Parameters<typeof waterMl>[0]

interface HistoryEntry extends Drink {
  date: string
  flags: NutrientFlags
  estimated: boolean
}

interface HistoryDay {
  date: string
  logged: boolean
  entries: number
  meals: number
  water: number
  food: NutrientMap
  mealProtein: number[]
  partial: NutrientCode[]
  incomplete: boolean
  estimatedShare: number
  targets: MacroTargets | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
    const known = days.map(({ food }) => food[code]).filter((value) => value !== undefined)
    if (known.length) average[code] = mean(known)
  }
  return average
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
function streak(days: HistoryDay[]): number {
  const backwards = days.map(({ logged }) => logged).reverse()
  if (!backwards[0]) backwards.shift()
  const gap = backwards.indexOf(false)
  return gap < 0 ? backwards.length : gap
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function historyDay(date: string, entries: HistoryEntry[], targets: MacroTargets | null): HistoryDay {
  const food = sumNutrients(entries)
  const logged = entries.length > 0
  const partial = NUTRIENT_CODES.filter((code) => TRACKED.includes(code) && food.flags[code] === 'partial')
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
function tracked(nutrients: NutrientMap): NutrientMap {
  const out: NutrientMap = {}
  for (const code of TRACKED) if (nutrients[code] !== undefined) out[code] = nutrients[code]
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
