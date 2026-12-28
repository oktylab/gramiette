import { NUTRIENT_CODES, type NutrientCode, type NutrientMap, unitOf } from '@/domain/nutrients'
import type { Cell } from './toCsv'

interface Columns {
  heads: string[]
  cells: (nutrients: NutrientMap) => Cell[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A column for each nutrient that occurs somewhere, so that the table stays readable. An empty cell is unknown, never 0.
export function nutrientColumns(maps: NutrientMap[]): Columns {
  const seen = new Set(maps.flatMap((map) => Object.keys(map)))
  const codes = NUTRIENT_CODES.filter((code) => seen.has(code))
  return { heads: codes.map(headOf), cells: (nutrients) => codes.map((code) => nutrients[code]) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function headOf(code: NutrientCode): string {
  const unit = unitOf(code)
  return `${code}_${unit === 'µg' ? 'ug' : unit}`
}
