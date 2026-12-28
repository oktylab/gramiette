import { describe, expect, it } from 'vitest'
import { convertAmount } from '@/rules/foods/convertAmount'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

const OIL: NutritionBasis = {
  basisUnit: 'ml',
  nutrients: {},
  density: 0.92,
  servings: [{ id: 'spoon', label: 'spoon', quantity: 10, unit: 'ml' }],
}
const SPOONS = 'serving:spoon'

const convert = (amount: number | null, from: string, to: string, food = OIL, imperial = false): number =>
  convertAmount(food, { amount, from, to, imperial })

describe('an amount in another unit', () => {
  it.each([
    [3, SPOONS, 'ml', 30],
    // 50 x 0.92, and 100 / 0.92 = 108.7
    [50, 'ml', 'g', 46],
    [100, 'g', 'ml', 109],
    // in quarters of a spoon, but never none
    [26, 'ml', SPOONS, 2.5],
    [1, 'ml', SPOONS, 0.25],
    [750, 'ml', 'l', 0.8],
  ])('%d %s in %s are %d', (amount, from, to, same) => {
    expect(convert(amount, from, to)).toBe(same)
  })

  it('is a usual one when nobody knows what the first one weighs', () => {
    const unweighed = { ...OIL, density: null }
    expect(convert(30, 'ml', 'g', unweighed)).toBe(100)
    expect(convert(30, 'ml', 'kg', unweighed)).toBe(0.1)
    expect(convert(30, 'ml', 'oz', unweighed)).toBe(4)
  })

  it('is a usual one when nothing was typed yet', () => {
    expect(convert(null, 'g', SPOONS)).toBe(1)
    expect(convert(null, 'g', 'tbsp')).toBe(1)
    expect(convert(null, 'g', 'tbsp', OIL, true)).toBe(4)
  })
})
