import { describe, expect, it } from 'vitest'
import { computeRecipe, recipeBasis } from '@/rules/meals/computeRecipe'
import { nutrientsFor } from '@/rules/nutrients/nutrientsFor'
import { multivitamin, oliveOil, peanutButter } from '../../builders/basisFoods'

// 200 g with 1200 kcal and 50 ml, which are 46 g, with 414 kcal
const sauce = [
  { food: peanutButter, amount: 200, unit: 'g' },
  { food: oliveOil, amount: 50, unit: 'ml' },
]

describe('the numbers of a recipe', () => {
  it('come from its ingredients', () => {
    const recipe = computeRecipe(sauce, { servings: 6 })
    expect(recipe.total.energy).toBeCloseTo(1614)
    expect(recipe.perServing.energy).toBeCloseTo(269)
    expect(recipe.rawWeightG).toBeCloseTo(246)
    expect(recipe.weightG).toBe(recipe.rawWeightG)
  })

  it('are worked out, and a least where an ingredient does not say', () => {
    const { flags, missing } = computeRecipe(sauce, { servings: 6 })
    expect(flags).toMatchObject({ energy: 'calculated', fat: 'calculated', protein: 'partial' })
    expect(missing).toMatchObject({ protein: 1, sugars: 1 })
  })

  it('are thinner once it was weighed with its water, and thicker once that is gone', () => {
    const per100 = (cookedWeightG: number): number | undefined =>
      recipeBasis(computeRecipe(sauce, { servings: 6, cookedWeightG }), 6).nutrients.energy
    expect(per100(807)).toBeCloseTo(200)
    expect(per100(200)).toBeCloseTo(807)
  })

  it('have no weight when that of one ingredient is not known', () => {
    const recipe = computeRecipe([...sauce, { food: multivitamin, amount: 1, unit: 'serving' }], { servings: 2 })
    expect([recipe.rawWeightG, recipe.weightG]).toEqual([null, null])
  })

  it('need something to be shared between', () => {
    expect(() => computeRecipe(sauce, { servings: 0 })).toThrow(expect.objectContaining({ code: 'invalid_amount' }))
    expect(() => computeRecipe([{ food: oliveOil, amount: 1, unit: 'package' }], { servings: 1 })).toThrow()
  })
})

describe('a recipe as a food', () => {
  it('is eaten by weight or by the portion', () => {
    const food = recipeBasis(computeRecipe(sauce, { servings: 6 }), 6)
    expect(nutrientsFor(food, { amount: 41, unit: 'g' }).nutrients.energy).toBeCloseTo(269)
    expect(nutrientsFor(food, { amount: 1, unit: 'serving' }).nutrients.energy).toBeCloseTo(269)
  })

  it('is eaten by the portion alone when it has no weight', () => {
    const pill = computeRecipe([{ food: multivitamin, amount: 3, unit: 'serving' }], { servings: 3 })
    const food = recipeBasis(pill, 3, 'part')
    expect(food).toMatchObject({ basisUnit: 'serving', servings: [{ label: 'part', quantity: 1, unit: 'serving' }] })
    expect(nutrientsFor(food, { amount: 2, unit: 'serving' }).nutrients.zinc).toBeCloseTo(20)
  })
})
