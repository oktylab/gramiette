import { describe, expect, it as base } from 'vitest'
import { ConversionError } from '@/shared/core/errors'
import type { NutritionBasis } from '@/shared/schemas/foods/food'
import { equivalentAmount, gramsOf, resolveToBasis, tryToBasis } from '@/shared/calculations/foods/measure'
import { multivitamin, oliveOil, peanutButter } from '../../../plugins/builders/basisFoods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('of', () => (food: NutritionBasis, amount: number, unit: string): number | string => {
  const found = tryToBasis(food, { amount, unit })
  return found instanceof ConversionError ? found.code : found
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('an amount of a food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['g', 1],
    ['kg', 1000],
    ['mg', 0.001],
    ['oz', 28.349523125],
    ['lb', 453.59237],
  ] as const)('one %s weighs %d g', ([unit, grams], { of }) => {
    expect(of(peanutButter, 1, unit)).toBeCloseTo(grams, 9)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['ml', 1],
    ['cl', 10],
    ['dl', 100],
    ['l', 1000],
    ['tsp', 4.92892159375],
    ['tbsp', 14.78676478125],
    ['fl_oz', 29.5735295625],
    ['cup', 236.5882365],
  ] as const)('one %s fills %d ml', ([unit, millilitres], { of }) => {
    expect(of(oliveOil, 1, unit)).toBeCloseTo(millilitres, 9)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is counted by its portions and its pack, the usual portion when none is named', ({ of }) => {
    expect(of(peanutButter, 3, 'serving:spoon')).toBe(48)
    expect(of(peanutButter, 0.5, 'serving:jar')).toBe(85)
    expect(of(peanutButter, 2, 'package')).toBe(700)
    expect(of(peanutButter, 1, 'serving')).toBe(16)
    for (const defaultServingId of [null, 'gone'])
      expect(of({ ...peanutButter, defaultServingId }, 1, 'serving'), `the first for ${defaultServingId}`).toBe(170)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('turns from grams into millilitres and back by the density, and not without one', ({ of }) => {
    expect(of(oliveOil, 46, 'g')).toBeCloseTo(50)
    expect(of({ ...oliveOil, basisUnit: 'g' }, 1, 'tbsp')).toBeCloseTo(13.604, 3)
    expect(gramsOf(oliveOil, { amount: 100, unit: 'ml' })).toBeCloseTo(92)
    expect(of(peanutButter, 15, 'ml')).toBe('needs_density')
    for (const density of [null, 0])
      expect(of({ ...oliveOil, density }, 15, 'g'), `density ${density}`).toBe('needs_density')
    expect(gramsOf({ ...oliveOil, density: null }, { amount: 100, unit: 'ml' })).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of a label that only states its servings is weighed by the serving that has a weight', ({ of }) => {
    expect(of(multivitamin, 1.5, 'serving:daily')).toBe(1.5)
    expect(of(multivitamin, 5, 'g'), 'none has').toBe('serving_basis')
    expect(equivalentAmount(multivitamin, { amount: 1, unit: 'serving' })).toBeNull()
    const one = { id: 'one', label: '1 bar', quantity: 1, unit: 'serving' as const }
    const weight = { id: 'weight', label: '1 bar', quantity: 40, unit: 'g' as const }
    const bar: NutritionBasis = { basisUnit: 'serving', nutrients: {}, servings: [one, weight] }
    expect(of(bar, 60, 'g')).toBe(1.5)
    expect(of(bar, 60, 'ml')).toBe('serving_basis')
    expect(equivalentAmount(bar, { amount: 2, unit: 'serving' })).toEqual({ quantity: 80, unit: 'g' })
    expect(of({ ...peanutButter, servings: [one] }, 1, 'serving:one'), 'of a food by weight').toBe('serving_basis')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is refused when it is none, or in a portion, a pack or a unit the food does not have', ({ of }) => {
    for (const amount of [0, -30, Number.NaN, Number.POSITIVE_INFINITY])
      expect(of(peanutButter, amount, 'g'), `${amount} g`).toBe('invalid_amount')
    expect(of(oliveOil, 1, 'serving')).toBe('no_serving')
    expect(of(peanutButter, 1, 'serving:slice')).toBe('no_serving')
    expect(of(oliveOil, 1, 'package')).toBe('no_serving')
    for (const unit of ['pinch', 'constructor']) expect(of(oliveOil, 1, unit), unit).toBe('unknown_unit')
    expect(() => resolveToBasis(oliveOil, { amount: 1, unit: 'pinch' })).toThrow(ConversionError)
  })
})
