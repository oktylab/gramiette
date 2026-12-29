import { describe, expect, it } from 'vitest'
import { inputOf, resizedInput } from '@/features/library/recipe/recipeInput'
import { ingredient, listedRecipe } from '../../../builders/recipes'

const BEEF = ingredient('beef', 200, 300)
const SAUCE = ingredient('sauce', 60, 200, { foodId: null, recipeId: 'r2' })
const GONE = ingredient('gone', 20, 200, { foodId: null })

describe('a recipe sent back as it is', () => {
  it('names each ingredient by its food, with the copy it has, or its recipe', () => {
    expect(inputOf(listedRecipe({ ingredients: [BEEF, SAUCE, GONE] })).ingredients).toEqual([
      { foodId: 'beef', kept: BEEF.snapshot, amount: 300, unit: 'g' },
      { recipeId: 'r2', amount: 200, unit: 'g' },
      { foodId: null, kept: GONE.snapshot, amount: 200, unit: 'g' },
    ])
  })
})

describe('a recipe for another number of portions', () => {
  it('takes every amount and the cooked weight with it', () => {
    const recipe = listedRecipe({ servings: 4, cookedWeightG: 401, ingredients: [BEEF, SAUCE] })
    expect(resizedInput(recipe, 2)).toMatchObject({
      servings: 2,
      cookedWeightG: 201,
      ingredients: [{ amount: 150 }, { amount: 100 }],
    })
  })

  it('has no cooked weight when none was given', () => {
    expect(resizedInput(listedRecipe({ ingredients: [BEEF] }), 8).cookedWeightG).toBeNull()
  })
})
