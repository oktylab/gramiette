import { sum } from '@/domain/numbers'
import { NUTRIENT_CODES, type NutrientCode, type NutrientFlags, type NutrientMap } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'
import { DRINKS_SLOT, waterMl } from '@/rules/meals/water'
import { sumNutrients } from '@/rules/nutrients/sumNutrients'

type Drink = Parameters<typeof waterMl>[0]

export interface HistoryEntry extends Drink {
  date: string
  flags: NutrientFlags
  estimated: boolean
}

export interface HistoryDose {
  date: string
  countsTowardTotals: boolean
  nutrients: NutrientMap
}

export interface HistoryDay {
  date: string
  logged: boolean
  entries: number
  meals: number
  water: number
  food: NutrientMap
  mealProtein: number[]
  supplements: NutrientMap
  partial: NutrientCode[]
  incomplete: boolean
  estimatedShare: number
  targets: MacroTargets | null
}

export const TRACKED: NutrientCode[] = [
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function historyDay(
  date: string,
  entries: HistoryEntry[],
  doses: HistoryDose[],
  targets: MacroTargets | null,
): HistoryDay {
  const food = sumNutrients(entries)
  const taken = sumNutrients(
    doses.filter(({ countsTowardTotals }) => countsTowardTotals).map(({ nutrients }) => ({ nutrients })),
  )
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
    supplements: tracked(taken.totals),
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
// A meal whose food states no protein is left out, because unknown is not 0 g.
function proteinByMeal(entries: HistoryEntry[]): number[] {
  const meals = new Map<string, number>()
  for (const { mealSlot, nutrients } of entries)
    if (nutrients.protein !== undefined) meals.set(mealSlot, (meals.get(mealSlot) ?? 0) + nutrients.protein)
  return [...meals.values()]
}
