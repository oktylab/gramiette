import type { BodyKind } from '@/domain/body'

export const WEIGHT_KG = { least: 20, most: 400 }

export const BODY_FAT_PERCENT = { least: 2, most: 75 }

const TAPE_CM = { least: 0.1, most: 400 }

export const READING_RANGE: Record<BodyKind, { least: number; most: number }> = {
  weight: WEIGHT_KG,
  waist: TAPE_CM,
  hips: TAPE_CM,
  chest: TAPE_CM,
  neck: TAPE_CM,
  arm: TAPE_CM,
  thigh: TAPE_CM,
  bodyFat: { ...BODY_FAT_PERCENT, least: 0.1 },
}

export const ASKED = {
  age: { least: 13, most: 100 },
  heightCm: { least: 100, most: 250 },
  weightKg: { least: 30, most: 300 },
}

export const RESTING_KCAL = { least: 600, most: 5000 }

export const WEIGHTS_DAYS_BACK = 730
