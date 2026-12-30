import { z } from 'zod'

export const MEASURED_UNITS = ['g', 'ml'] as const

export const BASIS_UNITS = [...MEASURED_UNITS, 'serving'] as const

export const MeasuredUnit = z.enum(MEASURED_UNITS)

export const BasisUnit = z.enum(BASIS_UNITS)

const GRAMS_IN_LB = 453.59237

export const CM_PER_IN = 2.54

const ML_IN_CUP = (231 * 16.387064) / 16

export const MASS_UNITS = { mg: 0.001, g: 1, kg: 1000, oz: GRAMS_IN_LB / 16, lb: GRAMS_IN_LB } as const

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

export const KJ_PER_KCAL = 4.184

export const SODIUM_TO_SALT = 2.5

const PER_GRAM = { g: 1, mg: 1e3, µg: 1e6 } as const

export const KMH = 3.6

export const EARTH_M = 6_371_009

export const DEGREE = Math.PI / 180

export type MeasuredUnit = z.infer<typeof MeasuredUnit>

export type BasisUnit = z.infer<typeof BasisUnit>

export type UnitSystem = 'metric' | 'imperial'

export type MassUnit = keyof typeof MASS_UNITS

export type VolumeUnit = keyof typeof VOLUME_UNITS

export const isMassUnit = (unit: string): unit is MassUnit => Object.hasOwn(MASS_UNITS, unit)

export const isVolumeUnit = (unit: string): unit is VolumeUnit => Object.hasOwn(VOLUME_UNITS, unit)

export const kgToLb = (kg: number): number => kg / (GRAMS_IN_LB / 1000)

export const lbToKg = (lb: number): number => lb * (GRAMS_IN_LB / 1000)

export const kcalToKj = (kcal: number): number => kcal * KJ_PER_KCAL

export const kjToKcal = (kj: number): number => kj / KJ_PER_KCAL

type NutrientMass = keyof typeof PER_GRAM

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function convertNutrientMass(amount: number, from: NutrientMass, to: NutrientMass): number {
  const [per, over] = [PER_GRAM[to], PER_GRAM[from]]
  return per >= over ? amount * (per / over) : amount / (over / per)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function parseNutrientUnit(written: string): NutrientMass | 'kcal' | 'kj' | null {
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
