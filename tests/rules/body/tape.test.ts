import { describe, expect, it } from 'vitest'
import { fatFromTape, waistToHeight } from '@/rules/body/tape'

// Worked out apart from the code with the equations of Hodgdon and Beckett (1984) for lengths in cm.
describe('body fat from a tape', () => {
  it('takes neck and waist of a man', () => {
    expect(fatFromTape({ sex: 'male', heightCm: 183 }, { neckCm: 40, waistCm: 92 })).toBe(19.3)
    // his hips change nothing
    expect(fatFromTape({ sex: 'male', heightCm: 183 }, { neckCm: 40, waistCm: 92, hipsCm: 101 })).toBe(19.3)
  })

  it('takes the hips of a woman too', () => {
    const tape = { neckCm: 33, waistCm: 76, hipsCm: 102 }
    expect(fatFromTape({ sex: 'female', heightCm: 170 }, tape)).toBe(29.6)
    expect(fatFromTape({ sex: 'female', heightCm: 170 }, { ...tape, hipsCm: undefined })).toBeNull()
  })

  it('is not worked out from what cannot be', () => {
    const tape = { neckCm: 40, waistCm: 92, hipsCm: 101 }
    expect(fatFromTape({ sex: 'other', heightCm: 183 }, tape)).toBeNull()
    expect(fatFromTape({ sex: null, heightCm: 183 }, tape)).toBeNull()
    expect(fatFromTape({ sex: 'male', heightCm: null }, tape)).toBeNull()
    expect(fatFromTape({ sex: 'male', heightCm: 183 }, { waistCm: 92 })).toBeNull()
    // the two were typed the wrong way round
    expect(fatFromTape({ sex: 'male', heightCm: 183 }, { neckCm: 92, waistCm: 40 })).toBeNull()
  })

  it('is no more than a body can hold', () => {
    expect(fatFromTape({ sex: 'male', heightCm: 150 }, { neckCm: 30, waistCm: 200 })).toBeNull()
  })
})

describe('waist to height', () => {
  it('is a share of the height', () => {
    expect(waistToHeight(92, 183)).toBe(0.5) // 0.5027
    expect(waistToHeight(70, 170)).toBe(0.41) // 0.4118
  })

  it('needs the height', () => {
    expect(waistToHeight(92, null)).toBeNull()
  })
})
