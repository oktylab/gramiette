export const NUTRIENT_UNITS = ['kcal', 'g', 'mg', 'µg'] as const
export type NutrientUnit = (typeof NUTRIENT_UNITS)[number]

// What every number of it is stored in. A list of nutrients stands in this order.
const UNITS = {
  energy: 'kcal',
  protein: 'g',
  carbohydrate: 'g',
  fat: 'g',
  fibre: 'g',
  sugars: 'g',
  starch: 'g',
  saturated_fat: 'g',
  monounsaturated_fat: 'g',
  polyunsaturated_fat: 'g',
  trans_fat: 'g',
  omega3_ala: 'g',
  omega3_epa: 'mg',
  omega3_dha: 'mg',
  cholesterol: 'mg',
  sodium: 'mg',
  potassium: 'mg',
  calcium: 'mg',
  magnesium: 'mg',
  phosphorus: 'mg',
  iron: 'mg',
  zinc: 'mg',
  copper: 'mg',
  manganese: 'mg',
  selenium: 'µg',
  iodine: 'µg',
  vitamin_a: 'µg',
  vitamin_b1: 'mg',
  vitamin_b2: 'mg',
  vitamin_b3: 'mg',
  vitamin_b5: 'mg',
  vitamin_b6: 'mg',
  vitamin_b7: 'µg',
  vitamin_b9: 'µg',
  vitamin_b12: 'µg',
  vitamin_c: 'mg',
  vitamin_d: 'µg',
  vitamin_e: 'mg',
  vitamin_k: 'µg',
  water: 'g',
  alcohol: 'g',
  caffeine: 'mg',
  creatine: 'g',
} as const satisfies Record<string, NutrientUnit>

export type NutrientCode = keyof typeof UNITS

export const NUTRIENT_CODES: NutrientCode[] = Object.keys(UNITS).filter(isNutrientCode)

// The nutrients that tell how complete a food is.
export const CORE_CODES: NutrientCode[] = [
  'energy',
  'protein',
  'carbohydrate',
  'fat',
  'fibre',
  'sugars',
  'saturated_fat',
  'sodium',
]

export const unitOf = (code: NutrientCode): NutrientUnit => UNITS[code]

// A code that is absent is unknown, 0 was measured or declared as zero. Nothing ever turns an absent value into 0.
export type NutrientMap = Partial<Record<NutrientCode, number>>

// A trace and a value below the limit: the source saw it but gives no number. A trace is stored as 0, the other not at all.
// Derived is worked out from another value (sodium from salt), calculated from a recipe or a chemical form, and partial is
// a sum in which somebody did not know the value, so the least it can be.
export const NUTRIENT_FLAGS = ['trace', 'below_limit', 'estimated', 'derived', 'calculated', 'partial'] as const
export type NutrientFlag = (typeof NUTRIENT_FLAGS)[number]
export type NutrientFlags = Partial<Record<NutrientCode, NutrientFlag>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isNutrientCode(code: string): code is NutrientCode {
  return Object.hasOwn(UNITS, code)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapNutrients<V>(
  nutrients: NutrientMap,
  change: (value: number, code: NutrientCode) => V,
): Partial<Record<NutrientCode, V>> {
  const changed: Partial<Record<NutrientCode, V>> = {}
  for (const code of Object.keys(nutrients).filter(isNutrientCode)) {
    const value = nutrients[code]
    if (value !== undefined) changed[code] = change(value, code)
  }
  return changed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Of what a file or a service says only the nutrients known here, with an amount that can be.
export function cleanNutrients(given: Record<string, unknown>): NutrientMap {
  const clean: NutrientMap = {}
  for (const code of Object.keys(given).filter(isNutrientCode)) {
    const amount = typeof given[code] === 'string' ? Number(given[code]) : given[code]
    if (typeof amount === 'number' && amount >= 0 && amount < Infinity) clean[code] = amount
  }
  return clean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From 0 to 1: how many of the main nutrients a food knows, to two decimals.
export function completeness(nutrients: NutrientMap): number {
  const unknown = CORE_CODES.filter((code) => nutrients[code] === undefined)
  return Number((1 - unknown.length / CORE_CODES.length).toFixed(2))
}

// What has a published reference value, in the order of the report.
export const DRI_CODES = [
  'vitamin_a',
  'vitamin_c',
  'vitamin_d',
  'vitamin_e',
  'vitamin_k',
  'vitamin_b1',
  'vitamin_b2',
  'vitamin_b3',
  'vitamin_b5',
  'vitamin_b6',
  'vitamin_b7',
  'vitamin_b9',
  'vitamin_b12',
  'calcium',
  'iron',
  'magnesium',
  'phosphorus',
  'potassium',
  'zinc',
  'copper',
  'manganese',
  'selenium',
  'iodine',
  'omega3_ala',
  'sodium',
  'caffeine',
] as const satisfies readonly NutrientCode[]
export type DriCode = (typeof DRI_CODES)[number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isDriCode(code: NutrientCode): code is DriCode {
  return DRI_CODES.some((known) => known === code)
}

// What the foods that bring most of a nutrient are compared by.
export const SOURCE_PORTIONS = ['100g', '100kcal'] as const
export type SourcePortion = (typeof SOURCE_PORTIONS)[number]

// A food of the catalogue that holds much of one nutrient.
export interface RichFood {
  id: string
  name: string
  names: Partial<Record<string, string>>
  source: string
  basisUnit: string
  /** of the nutrient in 100 of the basis unit */
  amount: number
  energy: number
}
