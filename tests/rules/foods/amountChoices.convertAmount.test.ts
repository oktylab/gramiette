import { describe, expect, it as base } from 'vitest'
import type { NutritionBasis } from '@/domain/food'
import { convertAmount } from '@/rules/foods/amountChoices'

type Ask = Partial<Parameters<typeof convertAmount>[1]>

const it = base
  .extend('oil', (): NutritionBasis => ({
    basisUnit: 'ml',
    nutrients: {},
    density: 0.92,
    servings: [{ id: 'spoon', label: 'spoon', quantity: 10, unit: 'ml' }],
  }))
  .extend(
    'convert',
    ({ oil }) =>
      (amount: number | null, from: string, to: string, more: Ask = {}): number =>
        convertAmount(oil, { amount, from, to, imperial: false, ...more }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('convertAmount, an amount in another unit', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    [3, 'serving:spoon', 'ml', 30],
    [50, 'ml', 'g', 46],
    [100, 'g', 'ml', 109],
    [26, 'ml', 'serving:spoon', 2.5],
    [1, 'ml', 'serving:spoon', 0.25],
    [750, 'ml', 'l', 0.8],
  ] as const)('%d %s in %s are %d', ([amount, from, to, same], { convert }) => {
    expect(convert(amount, from, to)).toBe(same)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a usual one when nobody knows what the first one weighs', ({ oil }) => {
    const unweighed = { ...oil, density: null }
    expect(convertAmount(unweighed, { amount: 30, from: 'ml', to: 'g', imperial: false })).toBe(100)
    expect(convertAmount(unweighed, { amount: 30, from: 'ml', to: 'kg', imperial: false })).toBe(0.1)
    expect(convertAmount(unweighed, { amount: 30, from: 'ml', to: 'oz', imperial: false })).toBe(4)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a usual one when nothing was typed yet', ({ convert }) => {
    expect(convert(null, 'g', 'serving:spoon')).toBe(1)
    expect(convert(null, 'g', 'tbsp')).toBe(1)
    expect(convert(null, 'g', 'tbsp', { imperial: true })).toBe(4)
  })
})
