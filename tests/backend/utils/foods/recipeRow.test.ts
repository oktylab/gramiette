import { describe, expect, it as base } from 'vitest'
import { recipeRow } from '@/backend/utils/foods/recipeRow'
import { nutrientsFor } from '@/shared/calculations/nutrients/amounts'
import type { Recipe } from '@/shared/schemas/foods/food'
import { multivitamin, oliveOil, peanutButter } from '../../../plugins/builders/basisFoods'
import { snapshotOf } from '../../../plugins/builders/diary'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('rowOf', () => (recipe: Partial<Recipe>, icon?: 'apple') => {
    const made = { servings: 6, cookedWeightG: null, split: false, notes: null, ingredients: [], ...recipe }
    const {
      basisUnit,
      nutrientFlags: flags = {},
      nutrients,
      servings = [],
      ...row
    } = recipeRow({
      name: 'Bread',
      icon,
      recipe: made,
    })
    return { ...row, basis: { basisUnit, flags, nutrients, servings } }
  })
  .extend('sauce', () => [
    { foodId: null, snapshot: snapshotOf(peanutButter), amount: 200, unit: 'g' },
    { foodId: null, snapshot: snapshotOf(oliveOil), amount: 50, unit: 'ml' },
  ])
  .extend('pill', () => [{ foodId: null, snapshot: snapshotOf(multivitamin), amount: 3, unit: 'serving' }])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('recipeRow, a recipe as a food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is eaten by weight or by the portion', ({ rowOf, sauce }) => {
    const { basis } = rowOf({ ingredients: sauce })
    expect(nutrientsFor(basis, { amount: 41, unit: 'g' }).nutrients.energy).toBeCloseTo(269)
    expect(nutrientsFor(basis, { amount: 1, unit: 'serving' }).nutrients.energy).toBeCloseTo(269)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is thinner once it was weighed with its water, and thicker once that is gone', ({ rowOf, sauce }) => {
    const per100 = (cookedWeightG: number): number | undefined =>
      rowOf({ ingredients: sauce, cookedWeightG }).basis.nutrients.energy
    expect(per100(807)).toBeCloseTo(200)
    expect(per100(200)).toBeCloseTo(807)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is eaten by the portion alone when it has no weight', ({ rowOf, pill }) => {
    const { basis } = rowOf({ ingredients: pill, servings: 3 })
    expect(basis).toMatchObject({ basisUnit: 'serving', servings: [{ quantity: 1, unit: 'serving' }] })
    expect(nutrientsFor(basis, { amount: 2, unit: 'serving' }).nutrients.zinc).toBeCloseTo(20)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the icon that was chosen, else the usual one of its name', ({ rowOf, sauce }) => {
    expect(rowOf({ ingredients: sauce }, 'apple').icon).toBe('apple')
    expect(rowOf({ ingredients: sauce }).icon).toBe('bread')
  })
})
