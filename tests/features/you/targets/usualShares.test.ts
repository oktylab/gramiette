import { describe, expect, it } from 'vitest'
import { usualShares } from '@/features/you/targets/usualShares'

describe('energy per meal', () => {
  it('starts from shares that make 100, whatever the meals are', () => {
    expect(usualShares(['breakfast', 'lunch', 'dinner', 'snacks'])).toEqual({
      breakfast: 25,
      lunch: 35,
      dinner: 30,
      snacks: 10,
    })
    for (const n of [1, 2, 3, 5, 6, 7, 10]) {
      const shares = Object.values(usualShares(Array.from({ length: n }, (_, i) => `meal_${i}`)))
      expect(
        shares.reduce((a, b) => a + b),
        `${n} meals`,
      ).toBe(100)
      expect(Math.min(...shares)).toBeGreaterThan(0)
    }
  })
})
