import { sum } from '@/domain/numbers'
import type { NutrientMap } from '@/domain/nutrients'

const TOLERATED = { kcal: 40, share: 0.25 }

const SLACK_G = 1

const MOST_KCAL = 902

const HOLDS_G = { g: 100, ml: 145 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energyLooksInconsistent(nutrients: NutrientMap): boolean {
  const { energy, protein, carbohydrate, fat, alcohol = 0, fibre = 0 } = nutrients
  if (energy === undefined || protein === undefined || carbohydrate === undefined || fat === undefined) return false
  const worked = sum([4 * protein, 4 * carbohydrate, 9 * fat, 7 * alcohol, 2 * fibre])
  const tolerated = Math.max(TOLERATED.kcal, TOLERATED.share * Math.max(worked, energy))
  return Math.abs(worked - energy) > tolerated
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function looksImpossible(nutrients: NutrientMap, per: 'g' | 'ml'): boolean {
  const { energy = 0, protein = 0, fat = 0, carbohydrate = 0 } = nutrients
  if (energy > MOST_KCAL || protein + fat + carbohydrate > HOLDS_G[per] + SLACK_G) return true
  return isLarger(nutrients.sugars, nutrients.carbohydrate) || isLarger(nutrients.saturated_fat, nutrients.fat)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isLarger(part: number | undefined, whole: number | undefined): boolean {
  return part !== undefined && whole !== undefined && part > whole + SLACK_G
}
