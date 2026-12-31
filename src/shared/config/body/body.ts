import type { Fixed } from '@/shared/core/fixed'
import type { BodyKind } from '@/shared/enums/body'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const BODY_RANGE = {
  birthYear: { least: 1900, most: 2100 },
  heightCm: { least: 50, most: 260 },
  trainingDays: { least: 0, most: 7 },
  weightKg: { least: 20, most: 400 },
  goalKg: { least: 25, most: 400 },
  scaleFatPct: { least: 2, most: 75 },
  typedFatPct: { least: 0.1, most: 75 },
  tapeCm: { least: 0.1, most: 400 },
  restingKcal: { least: 600, most: 5000 },
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const READING_RANGE: Fixed<Record<BodyKind, { least: number; most: number }>> = {
  weight: BODY_RANGE.weightKg,
  waist: BODY_RANGE.tapeCm,
  hips: BODY_RANGE.tapeCm,
  chest: BODY_RANGE.tapeCm,
  neck: BODY_RANGE.tapeCm,
  arm: BODY_RANGE.tapeCm,
  thigh: BODY_RANGE.tapeCm,
  bodyFat: BODY_RANGE.typedFatPct,
}
