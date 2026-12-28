import { describe, expect, it } from 'vitest'
import { cmToFeet, feetToCm } from '@/components/body/feet'
import { heightText } from '@/components/body/heightText'

describe('a height', () => {
  it('is said in cm, or in feet and inches', () => {
    expect(heightText(177.6, false)).toBe('178 cm')
    // 177.8 / 2.54 = 70 in = 5 ft 10
    expect(heightText(177.8, true)).toBe('5 ft 10')
  })

  it('is a whole foot more from the twelfth inch on', () => {
    // 182.5 / 2.54 = 71.85, so 72 in = 6 ft 0
    expect(cmToFeet(182.5)).toEqual({ feet: 6, inches: 0 })
  })

  it('takes 11 inches at most', () => {
    // 5 ft 11 = 71 in, 71 x 2.54 = 180.34
    expect(feetToCm({ feet: 5, inches: 14 })).toBeCloseTo(180.34)
  })
})
