import { AVERAGE_MEAL } from '@/backend/config/diary/averageMeal'
import type { AverageMeal } from '@/shared/schemas/diary/diary'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import { NUTRIENT_CODES } from '@/shared/enums/nutrients'
import type { NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { plainText } from '@/shared/utils/text'
import { sumNutrients } from '@/shared/calculations/nutrients/amounts'
import type { Slot } from './dayTotals'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Eaten {
  date: string
  nutrients: NutrientMap
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function averageMeal(eaten: Eaten[], share: number, targets: MacroTargets | null): AverageMeal {
  const meals = [...Map.groupBy(eaten, ({ date }) => date).values()]
    .map((entries) => sumNutrients(entries).totals)
    .filter(({ energy }) => energy)
  const days = meals.length
  if (days >= AVERAGE_MEAL.leastDays)
    return { basis: 'own', days, fromTargets: false, share, nutrients: meanOfDays(meals) }
  const own = targets?.energy ? targets : null
  const nutrients = partOf(own ?? AVERAGE_MEAL.typicalDay, share)
  return { basis: 'typical', days, fromTargets: own !== null, share, nutrients }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mealShare(slot: Slot, slots: readonly Slot[]): number {
  const { shares, leastShare } = AVERAGE_MEAL
  const main = mainMeal(slot)
  if (main) return shares[main]
  const mains = new Set(slots.flatMap((other) => mainMeal(other) ?? []))
  const left = 1 - [...mains].reduce((sum, meal) => sum + shares[meal], 0)
  const others = slots.filter((other) => !mainMeal(other)).length || 1
  return Math.max(leastShare, left / others)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function partOf({ energy, protein, carbohydrate, fat }: MacroTargets, share: number): NutrientMap {
  const stated = Object.entries({ energy, protein, carbohydrate, fat }).filter(([, amount]) => amount)
  return Object.fromEntries(stated.map(([code, amount = 0]) => [code, roundedNutrient(code, amount * share)]))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function mainMeal({ id, name }: Slot): keyof typeof AVERAGE_MEAL.shares | null {
  const words = plainText(`${id} ${name}`)
  if (/breakfast|petit|dejeuner du matin/.test(words)) return 'breakfast'
  if (/lunch|dejeuner/.test(words)) return 'lunch'
  if (/dinner|supper|diner|souper/.test(words)) return 'dinner'
  return null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function meanOfDays(days: NutrientMap[]): NutrientMap {
  const mean: NutrientMap = {}
  for (const code of NUTRIENT_CODES) {
    const known = days.flatMap((day) => day[code] ?? [])
    if (known.length === 0) continue
    const sum = known.reduce((total, value) => total + value, 0)
    mean[code] = roundedNutrient(code, sum / days.length)
  }
  return mean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const roundedNutrient = (code: string, value: number): number =>
  code === 'energy' ? Math.round(value) : Math.round(value * 10) / 10
