import type { FoodTableId } from '@/config/foodSources'
import { FOOD_GROUPS, type FoodGroup } from '@/domain/foodGroups'
import { isNutrientCode, type NutrientCode, type NutrientFlags, type NutrientMap, unitOf } from '@/domain/nutrients'
import { convertNutrientMass } from '@/domain/units'

type Unit = 'kcal' | 'g' | 'mg' | 'µg'

export type Columns = Partial<Record<NutrientCode, [unit: Unit, column: string, ...others: string[]]>>

export interface Values {
  nutrients: NutrientMap
  flags: NutrientFlags
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readValues(columns: Columns, values: Record<string, string>): Values {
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
function amountOf(text: string, unit: Unit, code: NutrientCode): number | null {
  const amount = Number(text.replace('~', ''))
  if (!text || !Number.isFinite(amount) || amount < 0) return null
  const target = unitOf(code)
  return unit === 'kcal' || target === 'kcal' ? amount : convertNutrientMass(amount, unit, target)
}

export type Groups = Partial<Record<FoodGroup | 'none', string[]>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function groupIn(table: FoodTableId, groups: Groups, theirs: string | null | undefined): FoodGroup | null {
  if (!theirs) return null
  const isTheirs = (name: string): boolean => name.toLowerCase() === theirs.toLowerCase()
  if (groups.none?.some(isTheirs)) return null
  const ours = FOOD_GROUPS.find((group) => groups[group]?.some(isTheirs))
  if (!ours)
    throw new Error(`${table} has a new food group, "${theirs}": sort it into one of ours in src/clients/foodTables`)
  return ours
}
