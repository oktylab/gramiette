import { NUTRIENT_CODES, type NutrientMap } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'
import { plainText } from '@/domain/text'
import { sumNutrients } from '@/rules/nutrients/amounts'
import type { Slot } from './dayTotals'

const LEAST_DAYS = 3

const REFERENCE_INTAKES: MacroTargets = { energy: 2000, fat: 70, carbohydrate: 260, protein: 50 }

const MAIN = { breakfast: 0.25, lunch: 0.3, dinner: 0.3 }

const LEAST = 0.05

interface Eaten {
  date: string
  nutrients: NutrientMap
}

interface AverageMeal {
  basis: 'own' | 'typical'
  days: number
  fromTargets: boolean
  share: number
  nutrients: NutrientMap
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function averageMeal(eaten: Eaten[], share: number, targets: MacroTargets | null): AverageMeal {
  const meals = [...Map.groupBy(eaten, ({ date }) => date).values()]
    .map((entries) => sumNutrients(entries).totals)
    .filter(({ energy }) => energy)
  const days = meals.length
  if (days >= LEAST_DAYS) return { basis: 'own', days, fromTargets: false, share, nutrients: meanOfDays(meals) }
  const own = targets?.energy ? targets : null
  const nutrients = partOf(own ?? REFERENCE_INTAKES, share)
  return { basis: 'typical', days, fromTargets: own !== null, share, nutrients }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function partOf({ energy, protein, carbohydrate, fat }: MacroTargets, share: number): NutrientMap {
  const stated = Object.entries({ energy, protein, carbohydrate, fat }).filter(([, amount]) => amount)
  return Object.fromEntries(stated.map(([code, amount = 0]) => [code, roundedNutrient(code, amount * share)]))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mealShare(slot: Slot, slots: Slot[]): number {
  const main = mainMeal(slot)
  if (main) return MAIN[main]
  const mains = new Set(slots.flatMap((other) => mainMeal(other) ?? []))
  const left = 1 - [...mains].reduce((sum, meal) => sum + MAIN[meal], 0)
  const others = slots.filter((other) => !mainMeal(other)).length || 1
  return Math.max(LEAST, left / others)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function mainMeal({ id, name }: Slot): keyof typeof MAIN | null {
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

const roundedNutrient = (code: string, value: number): number =>
  code === 'energy' ? Math.round(value) : Math.round(value * 10) / 10
