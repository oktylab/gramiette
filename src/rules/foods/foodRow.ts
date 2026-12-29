import type { NormalizedFood } from '@/domain/food'
import type { FoodGroup } from '@/domain/foodGroups'
import { completeness } from '@/domain/nutrients'
import { searchKey } from '@/domain/searchKey'
import { withoutNul } from './withoutNul'

const SEARCH_TEXT_LENGTH = 2000
const WITHOUT_CARBOHYDRATE: readonly (string | null)[] = ['meat', 'fish'] satisfies FoodGroup[]

type Told = Omit<NormalizedFood, 'barcodeAliases' | 'synonyms'>
export type FoodRow = Required<Told> & { barcodes: string[]; completeness: number; searchText: string }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a source says about a food, as the database keeps it.
export function foodRow(food: NormalizedFood): FoodRow {
  const { barcodeAliases = [], synonyms, names: named, scores, countries, ...told } = withoutNul(food)
  // a packed table says null, not undefined, for what others of its foods have and this one lacks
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
    // every language's name finds the food: "lait" finds the carton labelled "Milch"
    searchText: searchTextOf(told.name, told.brand, ...(synonyms ?? []), ...new Set(otherNames)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function searchTextOf(...parts: (string | null | undefined)[]): string {
  return searchKey(...parts).slice(0, SEARCH_TEXT_LENGTH)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// USDA leaves carbohydrate out of plain meat and fish because there is none to measure. What is breaded or marinated
// lists its own.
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
