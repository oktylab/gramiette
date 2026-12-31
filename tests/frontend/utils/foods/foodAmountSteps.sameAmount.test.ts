import { describe, expect, it } from 'vitest'
import type { NutritionBasis } from '@/shared/schemas/foods/food'
import { sameAmount } from '@/frontend/utils/foods/foodAmountSteps'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('sameAmount', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows the same amount said two ways', () => {
    const can: NutritionBasis = {
      nutrients: {},
      basisUnit: 'ml',
      servings: [{ id: 's', label: '1 can', quantity: 330, unit: 'ml' }],
    }
    expect(sameAmount(can, { amount: 1, unit: 'serving:s' }, { amount: 330, unit: 'ml' })).toBe(true)
    expect(sameAmount(can, { amount: 181, unit: 'ml' }, { amount: 183, unit: 'ml' })).toBe(true)
    expect(sameAmount(can, { amount: 1, unit: 'serving:s' }, { amount: 100, unit: 'ml' })).toBe(false)
    expect(sameAmount(can, { amount: 100, unit: 'g' }, { amount: 100, unit: 'ml' })).toBe(false)
  })
})
