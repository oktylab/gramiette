import type { BodyFatSource } from '@/domain/energy'
import type { LifeStage, Sex } from '@/domain/person'
import { clamp } from '@/domain/numbers'

// The equations were made with two kinds of bodies.
type EquationSex = 'male' | 'female'

export interface Body {
  sex: Sex
  /** with sex 'other': the equations to use, null for the mean of both */
  calcAs?: EquationSex | null
  age: number
  heightCm: number
  weightKg: number
  lifeStage?: LifeStage
  /** the newest values, if any */
  measured?: { bodyFatPct?: number; waistCm?: number; neckCm?: number; hipsCm?: number }
}

export interface BodyFat {
  pct: number
  source: BodyFatSource
  /** one standard deviation, percentage points */
  sd: number
}

export interface Composition {
  fat: BodyFat
  fatKg: number
  leanKg: number
}

// The share of fat in an ordinary build: our judgement, not a measured constant.
const ORDINARY_FAT = { male: 0.2, female: 0.28 } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bySex(person: Pick<Body, 'sex' | 'calcAs'>, equation: (sex: EquationSex) => number): number {
  const sex = person.sex === 'other' ? person.calcAs : person.sex
  return sex ? equation(sex) : (equation('male') + equation('female')) / 2
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The tape method of the U.S. Navy (Hodgdon and Beckett 1984), null when the numbers cannot give an answer.
export function navyBodyFat(
  sex: EquationSex,
  heightCm: number,
  { neckCm, waistCm, hipsCm }: { neckCm?: number; waistCm?: number; hipsCm?: number },
): number | null {
  if (!heightCm || !neckCm || !waistCm) return null
  if (sex === 'female' && !hipsCm) return null
  const girth = sex === 'male' ? waistCm - neckCm : waistCm + (hipsCm ?? 0) - neckCm
  if (girth <= 0) return null
  const density =
    sex === 'male'
      ? 1.0324 - 0.19077 * Math.log10(girth) + 0.15456 * Math.log10(heightCm)
      : 1.29579 - 0.35004 * Math.log10(girth) + 0.221 * Math.log10(heightCm)
  const pct = 495 / density - 450
  return pct >= 2 && pct <= 65 ? pct : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Relative fat mass (Woolcott and Bergman 2018): height and waist alone, and better than BMI.
export function relativeFatMass(sex: EquationSex, heightCm: number, waistCm: number): number {
  return (sex === 'male' ? 64 : 76) - (20 * heightCm) / waistCm
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// CUN-BAE (Gómez-Ambrosi 2012), the fallback for a rough split. In US women it is off by -0.2 points where the formula of
// Deurenberg is off by -2.3 (Woolcott 2018). Like every formula from BMI it takes muscle for fat.
export function bmiBodyFat(sex: EquationSex, age: number, bmi: number): number {
  const female = sex === 'female' ? 1 : 0
  return (
    -44.988 +
    0.503 * age +
    10.689 * female +
    3.172 * bmi -
    0.026 * bmi ** 2 +
    0.181 * bmi * female -
    0.02 * bmi * age -
    0.005 * bmi ** 2 * female +
    0.00021 * bmi ** 2 * age
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The best that the known values allow.
export function bodyFat(body: Body): BodyFat {
  const { heightCm, age, measured = {} } = body
  const { bodyFatPct, waistCm } = measured
  if (bodyFatPct) return fatOf(bodyFatPct, 'measured', 3)
  const tape = bySex(body, (sex) => navyBodyFat(sex, heightCm, measured) ?? NaN)
  if (Number.isFinite(tape)) return fatOf(tape, 'tape', 4)
  if (waistCm) {
    const pct = bySex(body, (sex) => relativeFatMass(sex, heightCm, waistCm))
    return fatOf(pct, 'waist', 4)
  }
  const pct = bySex(body, (sex) => bmiBodyFat(sex, age, bmiOf(body)))
  return fatOf(pct, 'bmi', 5)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fatOf(pct: number, source: BodyFatSource, sd: number): BodyFat {
  return { pct: Math.round(clamp(pct, 4, 60) * 10) / 10, source, sd }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bmiOf({ weightKg, heightCm }: Pick<Body, 'heightCm' | 'weightKg'>): number {
  return weightKg / (heightCm / 100) ** 2
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function composition(body: Body): Composition {
  const fat = bodyFat(body)
  const fatKg = (body.weightKg * fat.pct) / 100
  return { fat, fatKg, leanKg: body.weightKg - fatKg }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The weight for rules per kg (protein, fat, water), which come from people of ordinary build. With body fat measured or
// taped it is what this lean mass weighs in such a build, so muscle counts in full. Otherwise, above BMI 25, a quarter of
// the extra kilos counts, the usual adjusted weight.
export function referenceWeight(body: Body): number {
  const { fat, leanKg } = composition(body)
  if (fat.source === 'measured' || fat.source === 'tape')
    return Math.min(body.weightKg, leanKg / (1 - bySex(body, (sex) => ORDINARY_FAT[sex])))
  const at25 = 25 * (body.heightCm / 100) ** 2
  return body.weightKg <= at25 ? body.weightKg : at25 + 0.25 * (body.weightKg - at25)
}
