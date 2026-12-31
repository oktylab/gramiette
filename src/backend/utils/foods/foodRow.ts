import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { completeness } from '@/shared/calculations/nutrients/nutrientMap'
import { searchKey } from '@/shared/utils/text'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Told = Omit<NormalizedFood, 'barcodeAliases' | 'synonyms'>

export type FoodToStore = Required<Told> & { barcodes: string[]; completeness: number; searchText: string }

type FoodValues = Pick<FoodToStore, 'basisUnit' | 'nutrients' | 'nutrientFlags' | 'completeness' | 'qualityFlags'>

type StoredFood = FoodValues & Pick<FoodToStore, 'source' | 'attribution' | 'names' | 'barcodes'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const foodKey = ({ source, sourceId }: Pick<NormalizedFood, 'source' | 'sourceId'>): string =>
  `${source}:${sourceId}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodRow(food: NormalizedFood): FoodToStore {
  const { barcodeAliases = [], synonyms, names: named, scores, countries, ...told } = withoutNul(food)
  const names = named ?? {}
  const otherNames = Object.values(names).filter((name) => name !== told.name)
  const values = withKnownZeros(told)
  return {
    ...told,
    ...values,
    names,
    barcodes: [...new Set([told.barcode, ...barcodeAliases])].filter((code) => code !== null),
    scores: scores ?? {},
    countries: countries ?? [],
    completeness: completeness(values.nutrients),
    searchText: searchTextOf(told.name, told.brand, ...(synonyms ?? []), ...new Set(otherNames)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mergeFood(there: StoredFood, told: FoodToStore): FoodToStore | null {
  if (isFrom('Foundation', there) && isFrom('SR Legacy', told)) return null
  const names = { ...there.names, ...told.names }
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
function searchTextOf(...parts: (string | null | undefined)[]): string {
  return searchKey(...parts).slice(0, 2000)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withKnownZeros({
  source,
  category,
  nutrients,
  nutrientFlags,
}: Told): Pick<Told, 'nutrients' | 'nutrientFlags'> {
  const measured = nutrients.carbohydrate !== undefined || nutrients.protein === undefined
  const isWithout = source === 'usda' && !measured && (category === 'meat' || category === 'fish')
  if (!isWithout) return { nutrients, nutrientFlags }
  return {
    nutrients: { ...nutrients, carbohydrate: 0 },
    nutrientFlags: { ...nutrientFlags, carbohydrate: 'derived' },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isFrom(set: string, { source, attribution }: Pick<FoodToStore, 'source' | 'attribution'>): boolean {
  return source === 'usda' && attribution.endsWith(` ${set}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valuesOf({ basisUnit, nutrients, nutrientFlags, completeness, qualityFlags }: FoodValues): FoodValues {
  return { basisUnit, nutrients, nutrientFlags, completeness, qualityFlags }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withoutNul<T>(value: T): T {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the same value with shorter text
  return cleaned(value) as T
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cleaned(value: unknown): unknown {
  if (typeof value === 'string') return value.replaceAll('\u0000', '')
  if (Array.isArray(value)) return value.map(cleaned)
  if (value === null || typeof value !== 'object' || value instanceof Date) return value
  return Object.fromEntries(Object.entries(value).map(([key, inside]) => [cleaned(key), cleaned(inside)]))
}
