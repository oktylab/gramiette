import { isNutrientCode, type NutrientCode, type NutrientFlags, type NutrientMap, unitOf } from '@/domain/nutrients'
import { convertNutrientMass } from '@/domain/units'

type Unit = 'kcal' | 'g' | 'mg' | 'µg'

// The unit and the publisher's own name of the column; a second one speaks when the first says nothing exact. "~" before
// a name: the column is close to what the app means, not the same.
export type Columns = Partial<Record<NutrientCode, [unit: Unit, column: string, ...others: string[]]>>

export interface Values {
  nutrients: NutrientMap
  flags: NutrientFlags
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "traces" is a 0 marked as a trace; "<0.5" says how much it is not, so the value stays unknown and marked; "~3" is the
// publisher's own estimate.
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
