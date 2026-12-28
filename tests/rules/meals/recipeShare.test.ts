import { describe, expect, it } from 'vitest'
import type { FoodSnapshot } from '@/domain/food'
import { quickSnapshot } from '@/rules/meals/looseSnapshot'
import { recipeShare } from '@/rules/meals/recipeShare'

// 1000 g in four portions
const BY_WEIGHT: FoodSnapshot = {
  ...quickSnapshot({ name: 'Chili', nutrients: { energy: 122 } }),
  basisUnit: 'g',
  servings: [{ id: 'portion', label: 'portion', quantity: 250, unit: 'g' }],
  defaultServingId: 'portion',
}
const BY_PORTION = quickSnapshot({ name: 'Omelette', nutrients: { energy: 140 } })

describe('recipeShare', () => {
  it('goes by weight when the recipe has one', () => {
    expect(recipeShare({ snapshot: BY_WEIGHT, amount: 100, unit: 'g' }, { servings: 4, weightG: 1000 })).toBe(0.1)
    expect(recipeShare({ snapshot: BY_WEIGHT, amount: 2, unit: 'serving' }, { servings: 4, weightG: 1000 })).toBe(0.5)
  })

  it('goes by portions when the recipe lost its weight since', () => {
    // 500 g were two portions of 250 g
    expect(recipeShare({ snapshot: BY_WEIGHT, amount: 500, unit: 'g' }, { servings: 4, weightG: null })).toBe(0.5)
  })

  it('goes by portions when it never had one', () => {
    expect(recipeShare({ snapshot: BY_PORTION, amount: 1.5, unit: 'serving' }, { servings: 3, weightG: null })).toBe(
      0.5,
    )
  })
})
