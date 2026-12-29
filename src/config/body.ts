import type { BodyKind } from '@/domain/body'

// Outside of these a weight is a slip of the finger, or somebody else stood on the scale.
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

// What the screens ask of a person; the contracts take a little more. In years, cm and kg.
export const ASKED = {
  age: { least: 13, most: 100 },
  heightCm: { least: 100, most: 250 },
  weightKg: { least: 30, most: 300 },
}

// Measured in a lab, a day.
export const RESTING_KCAL = { least: 600, most: 5000 }

// As far back as one question to the engine may go, and further than the energy model looks.
export const WEIGHTS_DAYS_BACK = 730
