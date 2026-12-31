import { KCAL_PER_G } from '@/shared/config/nutrients/nutrients'
import { PLAUSIBLE } from '@/backend/config/nutrients/nutrients'
import type { MeasuredUnit } from '@/shared/enums/units'
import { sum } from '@/shared/utils/numbers'
import type { NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energyLooksInconsistent(nutrients: NutrientMap): boolean {
  const { energy, protein, carbohydrate, fat, alcohol = 0, fibre = 0 } = nutrients
  if (energy === undefined || protein === undefined || carbohydrate === undefined || fat === undefined) return false
  const worked = sum([
    KCAL_PER_G.protein * protein,
    KCAL_PER_G.carbohydrate * carbohydrate,
    KCAL_PER_G.fat * fat,
    PLAUSIBLE.kcalPerG.alcohol * alcohol,
    PLAUSIBLE.kcalPerG.fibre * fibre,
  ])
  const tolerated = Math.max(PLAUSIBLE.toleratedKcal, PLAUSIBLE.toleratedShare * Math.max(worked, energy))
  return Math.abs(worked - energy) > tolerated
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function looksImpossible(nutrients: NutrientMap, per: MeasuredUnit): boolean {
  const { energy = 0, protein = 0, fat = 0, carbohydrate = 0 } = nutrients
  const { mostKcal, holdsG, slackG } = PLAUSIBLE
  if (energy > mostKcal || protein + fat + carbohydrate > holdsG[per] + slackG) return true
  return isLarger(nutrients.sugars, nutrients.carbohydrate) || isLarger(nutrients.saturated_fat, nutrients.fat)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isLarger(part: number | undefined, whole: number | undefined): boolean {
  return part !== undefined && whole !== undefined && part > whole + PLAUSIBLE.slackG
}
