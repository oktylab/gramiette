import { z } from 'zod'

export const MACRO_CODES = ['protein', 'carbohydrate', 'fat'] as const

export const KCAL_PER_G: Record<MacroCode, number> = { protein: 4, carbohydrate: 4, fat: 9 }

export const NUTRIENT_UNITS = ['kcal', 'g', 'mg', 'µg'] as const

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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isNutrientCode(code: string): code is NutrientCode {
  return Object.hasOwn(UNITS, code)
}

export const NUTRIENT_CODES: NutrientCode[] = Object.keys(UNITS).filter(isNutrientCode)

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

export const NUTRIENT_FLAGS = ['trace', 'below_limit', 'estimated', 'derived', 'calculated', 'partial'] as const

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

export const SOURCE_PORTIONS = ['100g', '100kcal'] as const

export type NutrientUnit = (typeof NUTRIENT_UNITS)[number]

export type NutrientCode = keyof typeof UNITS

export const unitOf = (code: NutrientCode): NutrientUnit => UNITS[code]

const OfCode = z.enum(NUTRIENT_CODES)

export const NutrientMap = z.partialRecord(OfCode, z.number())

export type NutrientMap = z.infer<typeof NutrientMap>

export type NutrientFlag = (typeof NUTRIENT_FLAGS)[number]

export const NutrientFlags = z.partialRecord(OfCode, z.enum(NUTRIENT_FLAGS))

export type NutrientFlags = z.infer<typeof NutrientFlags>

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
export function completeness(nutrients: NutrientMap): number {
  const unknown = CORE_CODES.filter((code) => nutrients[code] === undefined)
  return Number((1 - unknown.length / CORE_CODES.length).toFixed(2))
}

export type DriCode = (typeof DRI_CODES)[number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isDriCode(code: NutrientCode): code is DriCode {
  return DRI_CODES.some((known) => known === code)
}

export type SourcePortion = (typeof SOURCE_PORTIONS)[number]

export const RichFood = z.object({
  id: z.guid(),
  name: z.string(),
  names: z.partialRecord(z.string(), z.string()),
  source: z.string(),
  basisUnit: z.string(),
  amount: z.number(),
  energy: z.number(),
})

export type RichFood = z.infer<typeof RichFood>

export type MacroCode = (typeof MACRO_CODES)[number]
