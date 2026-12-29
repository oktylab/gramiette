import { describe, expect, it } from 'vitest'
import { bmiBodyFat, bodyFat, composition, navyBodyFat, referenceWeight, relativeFatMass } from '@/rules/energy/body'
import { MAN, WOMAN } from '../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// worked out by hand from the equations of the papers
describe('body fat', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tape, waist, BMI', () => {
    expect(navyBodyFat('male', 180, { waistCm: 85, neckCm: 38 })).toBeCloseTo(16.4, 0)
    expect(relativeFatMass('male', 180, 90)).toBe(24)
    expect(relativeFatMass('female', 165, 75)).toBe(32)
    expect(bmiBodyFat('male', 30, 25)).toBeCloseTo(22.0895, 4) // -44.988 + 15.09 + 79.3 - 16.25 - 15 + 3.9375
    expect(bmiBodyFat('female', 30, 25)).toBeCloseTo(34.1785, 4) // + 10.689 + 4.525 - 3.125
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('uses the best thing known', () => {
    expect(bodyFat({ ...MAN, measured: { bodyFatPct: 14, waistCm: 90, neckCm: 38 } })).toMatchObject({
      pct: 14,
      source: 'measured',
    })
    expect(bodyFat({ ...MAN, measured: { waistCm: 90, neckCm: 38 } }).source).toBe('tape')
    expect(bodyFat({ ...MAN, measured: { waistCm: 90 } }).source).toBe('waist')
    expect(bodyFat(MAN).source).toBe('bmi')
    expect(composition(MAN).fat.source).toBe('bmi')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('extra kilos count for a quarter in per-kg rules, unless they are known to be muscle', () => {
    expect(referenceWeight(MAN)).toBe(80)
    expect(referenceWeight({ ...MAN, weightKg: 121 })).toBeCloseTo(91, 5) // 81 + 0.25 × 40
    expect(referenceWeight({ ...MAN, weightKg: 95, measured: { bodyFatPct: 14 } })).toBe(95)
    expect(referenceWeight({ ...MAN, weightKg: 120, measured: { bodyFatPct: 40 } })).toBeCloseTo(90, 5) // 72 kg lean ÷ 0.8
    expect(referenceWeight({ ...WOMAN, weightKg: 90, measured: { bodyFatPct: 40 } })).toBeCloseTo(75, 5) // 54 ÷ 0.72
  })
})
