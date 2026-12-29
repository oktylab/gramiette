import { type FoodRow, searchTextOf } from './foodRow'

type Values = Pick<FoodRow, 'basisUnit' | 'nutrients' | 'nutrientFlags' | 'completeness' | 'qualityFlags'>
export type StoredFood = Values & Pick<FoodRow, 'source' | 'attribution' | 'names' | 'barcodes'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A food that is here already, after its source told about it again; null when it stays as it is.
export function mergeFood(there: StoredFood, told: FoodRow): FoodRow | null {
  // two USDA sets share their numbers, and the newer one was measured
  if (isFrom('Foundation', there) && isFrom('SR Legacy', told)) return null
  const names = { ...there.names, ...told.names }
  // the names it no longer tells find the food as before
  const kept = new Set(Object.values(names))
  for (const name of [told.name, ...Object.values(told.names)]) kept.delete(name)
  const replaces = isFrom('SR Legacy', there) && isFrom('Foundation', told)
  const lostEnergy = there.nutrients.energy !== undefined && told.nutrients.energy === undefined
  const barcodes = [...new Set([...there.barcodes, ...told.barcodes])]
  const now = { ...told, names, barcodes, searchText: searchTextOf(told.searchText, ...kept) }
  return lostEnergy && !replaces ? { ...now, ...valuesOf(there) } : now
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isFrom(set: string, { source, attribution }: Pick<FoodRow, 'source' | 'attribution'>): boolean {
  return source === 'usda' && attribution.endsWith(` ${set}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valuesOf({ basisUnit, nutrients, nutrientFlags, completeness, qualityFlags }: Values): Values {
  return { basisUnit, nutrients, nutrientFlags, completeness, qualityFlags }
}
