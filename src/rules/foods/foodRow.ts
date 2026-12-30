import type { NormalizedFood } from '@/domain/food'
import type { FoodGroup } from '@/domain/foodGroups'
import { completeness } from '@/domain/nutrients'
import { searchKey } from '@/domain/text'

const SEARCH_TEXT_LENGTH = 2000

const WITHOUT_CARBOHYDRATE: readonly (string | null)[] = ['meat', 'fish'] satisfies FoodGroup[]

type Told = Omit<NormalizedFood, 'barcodeAliases' | 'synonyms'>

export type FoodRow = Required<Told> & { barcodes: string[]; completeness: number; searchText: string }

type Values = Pick<FoodRow, 'basisUnit' | 'nutrients' | 'nutrientFlags' | 'completeness' | 'qualityFlags'>

type StoredFood = Values & Pick<FoodRow, 'source' | 'attribution' | 'names' | 'barcodes'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodRow(food: NormalizedFood): FoodRow {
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
function searchTextOf(...parts: (string | null | undefined)[]): string {
  return searchKey(...parts).slice(0, SEARCH_TEXT_LENGTH)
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
  if (source !== 'usda' || measured || !WITHOUT_CARBOHYDRATE.includes(category)) return { nutrients, nutrientFlags }
  return {
    nutrients: { ...nutrients, carbohydrate: 0 },
    nutrientFlags: { ...nutrientFlags, carbohydrate: 'derived' },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mergeFood(there: StoredFood, told: FoodRow): FoodRow | null {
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
function isFrom(set: string, { source, attribution }: Pick<FoodRow, 'source' | 'attribution'>): boolean {
  return source === 'usda' && attribution.endsWith(` ${set}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valuesOf({ basisUnit, nutrients, nutrientFlags, completeness, qualityFlags }: Values): Values {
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
