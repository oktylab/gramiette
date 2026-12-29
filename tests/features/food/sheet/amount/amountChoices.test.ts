import { describe, expect, it as base } from 'vitest'
import { amountChoices } from '@/features/food/sheet/amount/amountChoices'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

/** `choicesOf(known, more)`: the amounts of a can of cola, after what is known of the person and more of the food */
const it = base.extend(
  'choicesOf',
  () =>
    (
      known: Partial<Parameters<typeof amountChoices>[1]> = {},
      more: Partial<NutritionBasis> = {},
    ): ReturnType<typeof amountChoices> => {
      const packageQuantity = { quantity: 330, unit: 'ml' as const }
      const cola = { basisUnit: 'ml' as const, nutrients: { energy: 42 }, servings: [], packageQuantity, ...more }
      return amountChoices(cola, { used: [], units: ['ml', 'package', 'fl_oz'], imperial: false, ...known })
    },
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('amountChoices, the amounts one tap away', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('start with how it was logged before', ({ choicesOf }) => {
    const used = [
      { amount: 250, unit: 'ml' },
      { amount: 500, unit: 'ml' },
    ]
    expect(choicesOf({ used }).slice(0, 2)).toEqual(used)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offer the whole can as an amount, and as a pack to those who count in ounces', ({ choicesOf }) => {
    expect(choicesOf()).toContainEqual({ amount: 330, unit: 'ml' })
    expect(choicesOf({ imperial: true })).toContainEqual({ amount: 4, unit: 'fl_oz' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave out what is nearly the same, and stop at four', ({ choicesOf }) => {
    const used = [331, 100, 150, 200, 250].map((amount) => ({ amount, unit: 'ml' }))
    const choices = choicesOf({ used })
    expect(choices).toEqual(used.slice(0, 4))
    expect(choicesOf({ used: used.slice(0, 1) })).not.toContainEqual({ amount: 330, unit: 'ml' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave out a unit the food no longer has', ({ choicesOf }) => {
    const used = [{ amount: 1, unit: 'serving:gone' }]
    expect(choicesOf({ used })).not.toContainEqual(used[0])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offer own portions', ({ choicesOf }) => {
    const glass = { id: 'u-1', label: 'My glass', quantity: 200, unit: 'ml' as const }
    const units = ['ml', 'package', 'fl_oz', 'serving:u-1']
    const choices = choicesOf({ units }, { servings: [glass] })
    expect(choices).toContainEqual({ amount: 1, unit: 'serving:u-1' })
  })
})
