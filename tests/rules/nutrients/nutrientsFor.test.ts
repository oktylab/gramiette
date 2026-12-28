import { describe, expect, it } from 'vitest'
import { nutrientsFor } from '@/rules/nutrients/nutrientsFor'
import { multivitamin, oliveOil, peanutButter } from '../../builders/basisFoods'

describe('the nutrients of an amount', () => {
  it('are those of 100 g for its part of them', () => {
    // a spoon and a half is 24 g
    const { nutrients, equivalent } = nutrientsFor(peanutButter, { amount: 1.5, unit: 'serving' })
    expect(nutrients).toEqual({ energy: 144, protein: 6, fat: 12, carbohydrate: 2.88, sugars: 0 })
    expect(equivalent).toEqual({ quantity: 24, unit: 'g' })
  })

  it('are those of a serving, times the servings', () => {
    expect(nutrientsFor(multivitamin, { amount: 2, unit: 'serving' }).nutrients).toEqual({ vitamin_c: 160, zinc: 20 })
  })

  it('say nothing about what the food does not state, and pass on what is said about the rest', () => {
    const { nutrients, flags } = nutrientsFor({ ...oliveOil, flags: { fat: 'derived' } }, { amount: 5, unit: 'ml' })
    expect(Object.keys(nutrients)).toEqual(['energy', 'fat'])
    expect(flags).toEqual({ fat: 'derived' })
  })
})
