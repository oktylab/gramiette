import { describe, expect, it } from 'vitest'
import { ConversionError } from '@/core/ConversionError'
import { type NutritionBasis, resolveToBasis, tryToBasis } from '@/rules/nutrients/toBasis'
import { multivitamin, oliveOil, peanutButter } from '../../builders/basisFoods'

const codeOf = (food: NutritionBasis, amount: number, unit: string): string | null => {
  const found = tryToBasis(food, { amount, unit })
  return found instanceof ConversionError ? found.code : null
}

describe('an amount of a food by weight', () => {
  it.each([
    [40, 'g', 40],
    [0.25, 'kg', 250],
    [2000, 'mg', 2],
    [4, 'oz', 113.398], // 4 × 28.3495
    [3, 'serving:spoon', 48],
    [0.5, 'serving:jar', 85],
    [2, 'package', 700],
  ])('%d %s are %d g', (amount, unit, grams) => {
    expect(resolveToBasis(peanutButter, { amount, unit })).toBeCloseTo(grams, 3)
  })

  it('takes the usual serving when none is named, and the first when none is usual', () => {
    expect(resolveToBasis(peanutButter, { amount: 1, unit: 'serving' })).toBe(16)
    expect(resolveToBasis({ ...peanutButter, defaultServingId: null }, { amount: 1, unit: 'serving' })).toBe(170)
    expect(resolveToBasis({ ...peanutButter, defaultServingId: 'gone' }, { amount: 1, unit: 'serving' })).toBe(170)
  })
})

describe('grams and millilitres', () => {
  it('turn into each other with a density', () => {
    expect(resolveToBasis(oliveOil, { amount: 46, unit: 'g' })).toBeCloseTo(50) // 46 ÷ 0.92
    const byWeight: NutritionBasis = { ...oliveOil, basisUnit: 'g' }
    expect(resolveToBasis(byWeight, { amount: 1, unit: 'tbsp' })).toBeCloseTo(13.604, 3) // 14.787 × 0.92
  })

  it('do not without one', () => {
    expect(codeOf(peanutButter, 15, 'ml')).toBe('needs_density')
    expect(codeOf({ ...oliveOil, density: null }, 15, 'g')).toBe('needs_density')
    expect(codeOf({ ...oliveOil, density: 0 }, 15, 'g')).toBe('needs_density')
  })
})

describe('a label that states its values for a serving only', () => {
  it('is counted in servings', () => {
    expect(resolveToBasis(multivitamin, { amount: 1.5, unit: 'serving:daily' })).toBe(1.5)
  })

  it('takes a weight when one of its servings has one', () => {
    const bar: NutritionBasis = {
      basisUnit: 'serving',
      nutrients: {},
      servings: [
        { id: 'one', label: '1 bar', quantity: 1, unit: 'serving' },
        { id: 'weight', label: '1 bar', quantity: 40, unit: 'g' },
      ],
    }
    expect(resolveToBasis(bar, { amount: 60, unit: 'g' })).toBe(1.5)
    expect(codeOf(bar, 60, 'ml')).toBe('serving_basis')
  })

  it('is not weighed when none has', () => {
    expect(codeOf(multivitamin, 5, 'g')).toBe('serving_basis')
  })
})

describe('what is refused', () => {
  it.each([0, -30, Number.NaN, Number.POSITIVE_INFINITY])('%d of anything', (amount) => {
    expect(codeOf(peanutButter, amount, 'g')).toBe('invalid_amount')
  })

  it('a serving, a pack or a unit that the food does not have', () => {
    expect(codeOf(oliveOil, 1, 'serving')).toBe('no_serving')
    expect(codeOf(peanutButter, 1, 'serving:slice')).toBe('no_serving')
    expect(codeOf(oliveOil, 1, 'package')).toBe('no_serving')
    expect(codeOf(oliveOil, 1, 'pinch')).toBe('unknown_unit')
  })

  it('a serving without a weight, of a food by weight', () => {
    const servings = [{ id: 'some', label: 'some', quantity: 1, unit: 'serving' as const }]
    expect(codeOf({ ...peanutButter, servings }, 1, 'serving:some')).toBe('serving_basis')
  })

  it('is thrown where nothing else can be done', () => {
    expect(() => resolveToBasis(oliveOil, { amount: 1, unit: 'pinch' })).toThrow(ConversionError)
  })
})
