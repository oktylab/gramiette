import type { NutrientMap } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'
import { sumNutrients } from '@/rules/nutrients/sumNutrients'
import { meanOfDays, roundedNutrient } from './meanOfDays'

// With fewer days than this the person's own average says too little.
const LEAST_DAYS = 3

// Regulation (EU) 1169/2011, annex XIII, part B: the reference intakes of an average adult.
const REFERENCE_INTAKES: MacroTargets = { energy: 2000, fat: 70, carbohydrate: 260, protein: 50 }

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
// What a meal usually is: the mean of the days that have it, or with too few of them its share of a whole day.
export function averageMeal(eaten: Eaten[], share: number, targets: MacroTargets | null): AverageMeal {
  const meals = [...Map.groupBy(eaten, ({ date }) => date).values()]
    .map((entries) => sumNutrients(entries).totals)
    // a glass of water or a supplement alone is no meal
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
