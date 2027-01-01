import type { FoodTableId } from '@/shared/enums/foodSources'
import { FOOD_GROUPS, type FoodGroup } from '@/shared/enums/foodGroups'
import type { NutrientCode } from '@/shared/enums/nutrients'
import { type NutrientFlags, type NutrientMap, type NutrientValues } from '@/shared/schemas/nutrients/nutrientMap'
import { isNutrientCode, unitOfNutrient } from '@/shared/calculations/nutrients/nutrientMap'
import { convertNutrientMass } from '@/shared/utils/units'
import type { Columns, ColumnUnit, Groups } from './tableSettings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readValues(columns: Columns, values: Record<string, string>): NutrientValues {
  const nutrients: NutrientMap = {}
  const flags: NutrientFlags = {}
  for (const [code, [unit, ...names]] of Object.entries(columns)) {
    if (!isNutrientCode(code)) continue
    const stated = names.flatMap((name) => {
      const text = values[name.replace('~', '')]
      return text === undefined ? [] : { text, isNear: name.startsWith('~') || text.startsWith('~') }
    })
    const best = stated.find(({ text }) => !text.startsWith('<')) ?? stated[0]
    if (!best) continue
    if (best.text === 'traces') {
      nutrients[code] = 0
      flags[code] = 'trace'
    } else if (best.text.startsWith('<')) flags[code] = 'below_limit'
    else {
      const value = amountOf(best.text, unit, code)
      if (value === null) continue
      nutrients[code] = value
      if (best.isNear) flags[code] = 'estimated'
    }
  }
  return { nutrients, flags }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function amountOf(text: string, unit: ColumnUnit, code: NutrientCode): number | null {
  const amount = Number(text.replace('~', ''))
  if (!text || !Number.isFinite(amount) || amount < 0) return null
  const target = unitOfNutrient(code)
  return unit === 'kcal' || target === 'kcal' ? amount : convertNutrientMass(amount, unit, target)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function groupIn(table: FoodTableId, groups: Groups, theirs: string | null | undefined): FoodGroup | null {
  if (!theirs) return null
  const isTheirs = (name: string): boolean => name.toLowerCase() === theirs.toLowerCase()
  if (groups.none?.some(isTheirs)) return null
  const ours = FOOD_GROUPS.find((group) => groups[group]?.some(isTheirs))
  if (!ours)
    throw new Error(
      `${table} has a new food group, "${theirs}": sort it into one of ours in tooling/config/foods/${table}.ts`,
    )
  return ours
}
