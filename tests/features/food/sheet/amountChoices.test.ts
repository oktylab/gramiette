import { describe, expect, it } from 'vitest'
import { amountChoices } from '@/features/food/sheet/amountChoices'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

const COLA: NutritionBasis = {
  basisUnit: 'ml',
  nutrients: { energy: 42 },
  servings: [],
  packageQuantity: { quantity: 330, unit: 'ml' },
}
const known = { used: [], units: ['ml', 'package', 'fl_oz'], imperial: false }

describe('the amounts one tap away', () => {
  it('start with how it was logged before', () => {
    const used = [
      { amount: 250, unit: 'ml' },
      { amount: 500, unit: 'ml' },
    ]
    expect(amountChoices(COLA, { ...known, used }).slice(0, 2)).toEqual(used)
  })

  it('offer the whole can as an amount, and as a pack to those who count in ounces', () => {
    expect(amountChoices(COLA, known)).toContainEqual({ amount: 330, unit: 'ml' })
    expect(amountChoices(COLA, { ...known, imperial: true })).toContainEqual({ amount: 4, unit: 'fl_oz' })
  })

  it('leave out what is nearly the same, and stop at four', () => {
    const used = [331, 100, 150, 200, 250].map((amount) => ({ amount, unit: 'ml' }))
    const choices = amountChoices(COLA, { ...known, used })
    expect(choices).toEqual(used.slice(0, 4))
    expect(amountChoices(COLA, { ...known, used: used.slice(0, 1) })).not.toContainEqual({ amount: 330, unit: 'ml' })
  })

  it('leave out a unit the food no longer has', () => {
    const used = [{ amount: 1, unit: 'serving:gone' }]
    expect(amountChoices(COLA, { ...known, used })).not.toContainEqual(used[0])
  })

  it('offer own portions', () => {
    const glass = { id: 'u-1', label: 'My glass', quantity: 200, unit: 'ml' as const }
    const units = [...known.units, 'serving:u-1']
    const choices = amountChoices({ ...COLA, servings: [glass] }, { ...known, units })
    expect(choices).toContainEqual({ amount: 1, unit: 'serving:u-1' })
  })
})
