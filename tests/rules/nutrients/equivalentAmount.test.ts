import { describe, expect, it } from 'vitest'
import { equivalentAmount, gramsOf } from '@/rules/nutrients/equivalentAmount'
import { multivitamin, oliveOil, peanutButter } from '../../builders/basisFoods'

describe('what an amount weighs or fills', () => {
  it('is in the unit the food is known by', () => {
    expect(equivalentAmount(peanutButter, { amount: 2, unit: 'serving' })).toEqual({ quantity: 32, unit: 'g' })
    expect(equivalentAmount(oliveOil, { amount: 1, unit: 'cl' })).toEqual({ quantity: 10, unit: 'ml' })
  })

  it('comes from a serving with a weight when the values are for a serving', () => {
    const soup = {
      ...multivitamin,
      servings: [...(multivitamin.servings ?? []), { id: 'bowl', label: '1 bowl', quantity: 250, unit: 'ml' as const }],
    }
    expect(equivalentAmount(soup, { amount: 2, unit: 'serving:daily' })).toEqual({ quantity: 500, unit: 'ml' })
  })

  it('is not known when nothing states it', () => {
    expect(equivalentAmount(multivitamin, { amount: 1, unit: 'serving' })).toBeNull()
    expect(equivalentAmount(peanutButter, { amount: 1, unit: 'cup' })).toBeNull()
  })

  it('is grams for a recipe, by the density where it has to be', () => {
    expect(gramsOf(oliveOil, { amount: 100, unit: 'ml' })).toBeCloseTo(92)
    expect(gramsOf({ ...oliveOil, density: null }, { amount: 100, unit: 'ml' })).toBeNull()
    expect(gramsOf(multivitamin, { amount: 1, unit: 'serving' })).toBeNull()
  })
})
