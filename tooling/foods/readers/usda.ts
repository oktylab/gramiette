import { LICENSES } from '@/backend/config/foods/licenses'
import { LETTERS } from '@/shared/config/foods/limits'
import type { FoodMark } from '@/shared/enums/foodSources'
import { NUTRIENT_CODES, type NutrientCode } from '@/shared/enums/nutrients'
import { type NutrientFlags, type NutrientMap, type NutrientValues } from '@/shared/schemas/nutrients/nutrientMap'
import { unitOfNutrient } from '@/shared/calculations/nutrients/nutrientMap'
import { convertNutrientMass, kjToKcal, parseNutrientUnit } from '@/shared/utils/units'
import { energyLooksInconsistent } from '@/backend/utils/nutrients/plausible'
import { USDA } from '../config/usda'
import { groupIn } from './columns'
import type { ReadFood } from './packedTable'
import { tableFood } from './tableFood'
import { densityOf, servingsFrom } from './usdaPortions'
import { FdcFood } from '../schemas/usda'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const readUsda: ReadFood = (raw) => {
  if (raw === null) return null
  const food = FdcFood.parse(raw)
  const values = valuesOf(food)
  const { nutrients } = values
  return tableFood('usda', values, {
    sourceId: keyOf(food),
    name: food.description.slice(0, LETTERS.foodName),
    category: groupIn('usda', USDA.groups, food.foodCategory?.description),
    icon: food.icon,
    ...servingsFrom(food.foodPortions),
    density: densityOf(food.foodPortions),
    attribution: `${LICENSES.usda.attribution} ${food.dataType}`.trim(),
    sourceUrl: `https://fdc.nal.usda.gov/food-details/${food.fdcId}/nutrients`,
    qualityFlags: marksOf(nutrients),
    sourceUpdatedAt: food.publicationDate ? new Date(food.publicationDate) : null,
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function marksOf(nutrients: NutrientMap): FoodMark[] {
  const isEmpty = Object.keys(nutrients).length === 0
  return [
    ...(isEmpty ? (['no_nutrition_data'] as const) : []),
    ...(energyLooksInconsistent(nutrients) ? (['energy_inconsistent'] as const) : []),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function keyOf({ ndbNumber, fdcId }: FdcFood): string {
  return ndbNumber ? String(ndbNumber) : `fdc${fdcId}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valuesOf({ foodNutrients }: FdcFood): NutrientValues {
  const nutrients: NutrientMap = {}
  const flags: NutrientFlags = {}
  const ranks = new Map<NutrientCode, number>()
  for (const { nutrient, amount } of foodNutrients) {
    const code = codeOf(nutrient.id)
    const rank = code ? rankOf(code, nutrient.id) : Infinity
    if (!code || amount === undefined || (ranks.get(code) ?? Infinity) <= rank) continue
    const value = inOurUnit(code, nutrient.unitName, amount)
    if (value === null) continue
    nutrients[code] = value
    ranks.set(code, rank)
  }
  const kj = foodNutrients.findLast(
    ({ nutrient }) => nutrient.id === USDA.energyInKj && /^kj$/i.test(nutrient.unitName),
  )
  if (nutrients.energy === undefined && kj?.amount !== undefined) {
    nutrients.energy = kjToKcal(kj.amount)
    flags.energy = 'derived'
  }
  return { nutrients, flags }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const codeOf = (number: number): NutrientCode | undefined =>
  NUTRIENT_CODES.find((code) => USDA.numbers[code]?.includes(number))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const rankOf = (code: NutrientCode, number: number): number => USDA.numbers[code]?.indexOf(number) ?? Infinity

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inOurUnit(code: NutrientCode, theirs: string, amount: number): number | null {
  const unit = parseNutrientUnit(theirs)
  const ours = unitOfNutrient(code)
  if (amount < 0 || unit === null || unit === 'kj') return null
  if (ours === 'kcal' || unit === 'kcal') return ours === unit ? amount : null
  return convertNutrientMass(amount, unit, ours)
}
