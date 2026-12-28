import { describe, expect, it } from 'vitest'
import type { FoodSnapshot } from '@/domain/food'
import { quickSnapshot } from '@/rules/meals/looseSnapshot'
import { refit } from '@/rules/meals/refit'

const BY_PORTION = quickSnapshot({ name: 'Sauce', nutrients: { energy: 35 } })
// 500 g in four portions
const BY_WEIGHT: FoodSnapshot = {
  ...BY_PORTION,
  basisUnit: 'g',
  servings: [{ id: 'portion', label: 'portion', quantity: 125, unit: 'g' }],
  defaultServingId: 'portion',
}

describe('refit', () => {
  it('leaves an amount the changed recipe still understands', () => {
    expect(refit({ snapshot: BY_WEIGHT, amount: 250, unit: 'g' }, BY_WEIGHT)).toEqual({ amount: 250, unit: 'g' })
    expect(refit({ snapshot: BY_WEIGHT, amount: 2, unit: 'serving' }, BY_PORTION)).toEqual({
      amount: 2,
      unit: 'serving',
    })
  })

  it('turns grams into portions when the recipe lost its weight', () => {
    expect(refit({ snapshot: BY_WEIGHT, amount: 250, unit: 'g' }, BY_PORTION)).toEqual({ amount: 2, unit: 'serving' })
  })

  it('does not hide a unit nobody understands', () => {
    expect(() => refit({ snapshot: BY_PORTION, amount: 1, unit: 'cup' }, BY_WEIGHT)).toThrow()
  })
})
