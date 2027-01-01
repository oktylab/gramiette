import {
  bmiBodyFat,
  bodyFat,
  kcalPerKg,
  navyBodyFat,
  referenceWeight,
  relativeFatMass,
} from '@/shared/calculations/body/composition'
import { describe, expect, it } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { MAN, WOMAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('body fat', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is worked out as published, from the tape, the waist or the BMI', () => {
    expect(navyBodyFat('male', 180, { waistCm: 85, neckCm: 38 })).toBeCloseTo(16.1, 1)
    expect(navyBodyFat('female', 165, { waistCm: 75, neckCm: 33, hipsCm: 98 })).toBeCloseTo(28.4, 1)
    expect(navyBodyFat('female', 165, { waistCm: 75, neckCm: 33 }), 'a woman needs the hips').toBeNull()
    expect(navyBodyFat('male', 180, { waistCm: 38, neckCm: 38 }), 'no waist to speak of').toBeNull()
    expect(relativeFatMass('male', 180, 90)).toBe(24)
    expect(relativeFatMass('female', 165, 75)).toBe(32)
    expect(bmiBodyFat('male', 30, 25)).toBeCloseTo(22.0895, 4)
    expect(bmiBodyFat('female', 30, 25)).toBeCloseTo(34.1785, 4)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes from the best thing known, and between the sexes for who chose none', () => {
    const neckCm = 38
    const known = [
      [
        { bodyFatPct: 14, waistCm: 90, neckCm },
        { pct: 14, source: 'measured' },
      ],
      [
        { waistCm: 85, neckCm },
        { pct: 16.1, source: 'tape' },
      ],
      [{ waistCm: 90 }, { pct: 24, source: 'waist' }],
      [{}, { source: 'bmi' }],
    ] as const
    for (const [measured, fat] of known) expect.soft(bodyFat({ ...MAN, measured }), fat.source).toMatchObject(fat)
    const other = { ...MAN, sex: 'other', measured: { waistCm: 90 } } as const
    expect(bodyFat(other).pct, 'half of 24 and of 36').toBe(30)
    expect(bodyFat({ ...other, calcAs: 'female' }).pct).toBe(36)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the kilos that count', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are a quarter of those over a BMI of 25, unless they are known to be muscle', () => {
    expect(referenceWeight(MAN)).toBe(80)
    expect(referenceWeight({ ...MAN, weightKg: 121 }), '81 and a quarter of 40').toBeCloseTo(91, 5)
    expect(referenceWeight({ ...MAN, weightKg: 95, measured: { bodyFatPct: 14 } })).toBe(95)
    expect(referenceWeight({ ...MAN, weightKg: 120, measured: { bodyFatPct: 40 } })).toBeCloseTo(90, 5)
    expect(referenceWeight({ ...WOMAN, weightKg: 90, measured: { bodyFatPct: 40 } })).toBeCloseTo(75, 5)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('hold less energy in a lean body, and cost 200 kcal more to put on', () => {
    const held = (fatKg: number, gaining = false): number => Math.round(kcalPerKg(fatKg, gaining, energyConfig()))
    expect([8, 20, 30].map((fatKg) => held(fatKg))).toEqual([5131, 6832, 7478])
    expect(held(20, true)).toBe(7032)
  })
})
