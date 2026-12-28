// Grams and millilitres turn into each other only with a known density: nobody may guess 1 g/ml.
export const MEASURED_UNITS = ['g', 'ml'] as const
export const BASIS_UNITS = [...MEASURED_UNITS, 'serving'] as const
export type BasisUnit = (typeof BASIS_UNITS)[number]

// What a person measures in.
export type UnitSystem = 'metric' | 'imperial'

// The pound and the inch are defined in metric units; the rest follows from them (NIST Handbook 44, appendix C).
const GRAMS_IN_LB = 453.59237
export const CM_PER_IN = 2.54
// a US gallon is 231 cubic inches of 16.387064 ml, and a cup the sixteenth of one
const ML_IN_CUP = (231 * 16.387064) / 16

// In grams.
export const MASS_UNITS = { mg: 0.001, g: 1, kg: 1000, oz: GRAMS_IN_LB / 16, lb: GRAMS_IN_LB } as const
// In millilitres.
export const VOLUME_UNITS = {
  ml: 1,
  cl: 10,
  dl: 100,
  l: 1000,
  tsp: ML_IN_CUP / 48,
  tbsp: ML_IN_CUP / 16,
  fl_oz: ML_IN_CUP / 8,
  cup: ML_IN_CUP,
} as const

export type MassUnit = keyof typeof MASS_UNITS
export type VolumeUnit = keyof typeof VOLUME_UNITS

export const isMassUnit = (unit: string): unit is MassUnit => Object.hasOwn(MASS_UNITS, unit)
export const isVolumeUnit = (unit: string): unit is VolumeUnit => Object.hasOwn(VOLUME_UNITS, unit)

export const kgToLb = (kg: number): number => kg / (GRAMS_IN_LB / 1000)
export const lbToKg = (lb: number): number => lb * (GRAMS_IN_LB / 1000)

// The thermochemical calorie, which food tables count in.
export const KJ_PER_KCAL = 4.184
export const kcalToKj = (kcal: number): number => kcal * KJ_PER_KCAL
export const kjToKcal = (kj: number): number => kj / KJ_PER_KCAL

// Regulation (EU) 1169/2011: salt is sodium times 2.5.
export const SODIUM_TO_SALT = 2.5

const PER_GRAM = { g: 1, mg: 1e3, µg: 1e6 } as const
type NutrientMass = keyof typeof PER_GRAM

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Always by a whole number, multiplied or divided: a thousandth has no exact value in binary.
export function convertNutrientMass(amount: number, from: NutrientMass, to: NutrientMass): number {
  const [per, over] = [PER_GRAM[to], PER_GRAM[from]]
  return per >= over ? amount * (per / over) : amount / (over / per)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How a source or a label writes the unit of a nutrient. IU is refused on purpose: what one is worth depends on the
// vitamin and its form.
export function parseNutrientUnit(written: string): NutrientMass | 'kcal' | 'kj' | null {
  // NFKC makes the micro sign the Greek letter it looks like
  const unit = written
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\(s\)$/, '')
  if (/^(g|grams?)$/.test(unit)) return 'g'
  if (/^(mg|milligram)$/.test(unit)) return 'mg'
  if (/^(\u03bcg|ug|mcg|microgram)$/.test(unit)) return 'µg'
  if (/^(kcal|cal|calories?)$/.test(unit)) return 'kcal'
  return unit === 'kj' ? unit : null
}
