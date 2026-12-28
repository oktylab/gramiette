import { NUTRIENT_CODES, type NutrientCode } from '@/domain/nutrients'

// How a US label calls a nutrient (21 CFR 101.9 and 101.36), with the older names of the vitamins and what the database of
// the NIH writes. A plain mineral or vitamin is only itself: "Magnesium Oxide" is a compound and not all magnesium.
const NAMES: Partial<Record<NutrientCode, string[]>> = {
  energy: ['Calories', 'Energy'],
  fat: ['Fat', 'Total Fat', 'Fat (unspecified)', 'Total Fat (unspecified)'],
  cholesterol: ['Cholesterol'],
  carbohydrate: ['Carbohydrate', 'Carbohydrates', 'Total Carbohydrate', 'Total Carbohydrates'],
  fibre: ['Fiber', 'Fibre', 'Dietary Fiber', 'Dietary Fibre'],
  sugars: ['Sugar', 'Sugars', 'Total Sugar', 'Total Sugars'],
  protein: ['Protein', 'Total Protein', 'Protein (unspecified)', 'Total Protein (unspecified)'],

  vitamin_a: ['Vitamin A'],
  vitamin_b1: ['Thiamin', 'Vitamin B1'],
  vitamin_b2: ['Riboflavin', 'Vitamin B2'],
  vitamin_b3: ['Niacin', 'Vitamin B3'],
  vitamin_b5: ['Pantothenic Acid', 'Vitamin B5'],
  vitamin_b6: ['Vitamin B6'],
  vitamin_b7: ['Biotin', 'Vitamin B7'],
  vitamin_b9: ['Folate', 'Folic Acid', 'Vitamin B9'],
  vitamin_b12: ['Vitamin B12'],
  vitamin_c: ['Vitamin C'],
  vitamin_d: ['Vitamin D', 'Vitamin D2', 'Vitamin D3'],
  vitamin_e: ['Vitamin E'],
  vitamin_k: ['Vitamin K', 'Vitamin K1', 'Vitamin K2'],

  calcium: ['Calcium'],
  copper: ['Copper'],
  iodine: ['Iodine'],
  iron: ['Iron'],
  magnesium: ['Magnesium'],
  manganese: ['Manganese'],
  phosphorus: ['Phosphorus'],
  potassium: ['Potassium'],
  selenium: ['Selenium'],
  sodium: ['Sodium'],
  zinc: ['Zinc'],

  omega3_epa: ['EPA', 'Eicosapentaenoic Acid'],
  omega3_dha: ['DHA', 'Docosahexaenoic Acid'],
  caffeine: ['Caffeine'],
}

const CODES = new Map(
  NUTRIENT_CODES.flatMap((code) => (NAMES[code] ?? []).map((name) => [name.toLowerCase(), code] as const)),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The nutrient a line of a label is about, by the first of these names that says one.
export function nutrientOfName(...names: string[]): NutrientCode | null {
  for (const written of names) {
    const name = written.trim().toLowerCase()
    const code = CODES.get(name) ?? partOfFat(name)
    if (code) return code
  }
  return null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// These two may have more words behind them.
function partOfFat(name: string): NutrientCode | null {
  if (name.startsWith('saturated fat')) return 'saturated_fat'
  return name.startsWith('trans fat') ? 'trans_fat' : null
}
