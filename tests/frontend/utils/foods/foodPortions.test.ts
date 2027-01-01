import { describe, expect } from 'vitest'
import type { NutritionBasis, Portion } from '@/shared/schemas/foods/food'
import { portionFor } from '@/frontend/utils/foods/foodPortions'
import { it as base } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'starts',
    () =>
      (food: Partial<NutritionBasis>, last: Portion | null = null): string =>
        [false, true]
          .map((imperial) => portionFor({ basisUnit: 'g', nutrients: {}, ...food }, last, imperial))
          .map(({ amount, unit }) => `${amount} ${unit}`)
          .join(', '),
  )
  .extend('table', ({ starts }) => (label: string): string => {
    const cup = { id: 'p1', label: '1 cup, sliced', quantity: 170, unit: 'g' as const }
    return starts({ servings: [cup, { id: 'p7', label, quantity: 64, unit: 'g' }] })
  })
  .extend(
    'label',
    ({ starts }) =>
      (label: string, quantity: number, basisUnit: 'g' | 'ml' | 'serving' = 'g'): string =>
        starts({ basisUnit, servings: [{ id: 'pack', label, quantity, unit: basisUnit }], defaultServingId: 'pack' }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the amount a food starts with', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a food of a table is counted when the table counts one of it, and weighed otherwise', ({ starts, table }) => {
    for (const piece of ['1 egg', '1 medium apple', '1 slice, thin', ' 1 Fig ', '1 wing'])
      expect.soft(table(piece), piece).toBe('1 serving:p7, 1 serving:p7')
    const measures = ['1 tbsp, chopped', '1 fl oz', '1 can (12 fl oz)', '1 NLEA serving', '1 Pint']
    for (const other of [...measures, '3 eggs', '10 grapes', '1', '1 reference serving'])
      expect.soft(table(other), other).toBe('100 g, 3.5 oz')
    expect(starts({ basisUnit: 'ml' }), 'a drink').toBe('100 ml, 8 fl_oz')
    const cup = { id: 'p2', label: '1 cup, dry', quantity: 192, unit: 'g' as const }
    expect(starts({ servings: [cup], defaultServingId: 'p2' }), 'even where the cup is the usual one').toBe(
      '100 g, 3.5 oz',
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a product starts at the serving its label names, and at the amount when it names nothing else', ({ label }) => {
    for (const amount of ['40 g', '40g', '1,5 L', '40.0 g.', '30'])
      expect.soft(label(amount, 40), amount).toBe('40 g, 1 serving:pack')
    for (const name of ['2 wafers', '1 pot', '40 g (1 pot)', 'g'])
      expect.soft(label(name, 40), name).toBe('1 serving:pack, 1 serving:pack')
    expect(label('12,5 cl', 124.6, 'ml')).toBe('125 ml, 1 serving:pack')
    expect(label('1 reference serving', 28), 'which nobody eats by').toBe('100 g, 3.5 oz')
    expect(label('1 sachet', 1, 'serving'), 'without a weight').toBe('1 serving:pack, 1 serving:pack')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a pack is drunk whole up to half a litre, and never eaten whole', ({ starts }) => {
    const bottle = (quantity: number): string => starts({ basisUnit: 'ml', packageQuantity: { quantity, unit: 'ml' } })
    expect(bottle(249.6)).toBe('250 ml, 1 package')
    expect(bottle(500)).toBe('500 ml, 1 package')
    expect(bottle(501)).toBe('100 ml, 8 fl_oz')
    expect(starts({ packageQuantity: { quantity: 90, unit: 'g' } })).toBe('100 g, 3.5 oz')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('what was logged last time is offered again, as long as the food can still be measured like that', ({
    starts,
  }) => {
    const butter: Partial<NutritionBasis> = {
      servings: [{ id: 'spoon', label: '1 tablespoon', quantity: 16, unit: 'g' }],
      defaultServingId: 'spoon',
    }
    for (const [amount, unit] of [
      [35, 'g'],
      [0.5, 'serving:spoon'],
      [1, 'serving:u-4c1'],
    ] as const)
      expect.soft(starts(butter, { amount, unit }), unit).toBe(`${amount} ${unit}, ${amount} ${unit}`)
    for (const [amount, unit, why] of [
      [2, 'serving:slice', 'that serving is gone'],
      [100, 'ml', 'it cannot be measured like that any more'],
      [0, 'serving:u-4c1', 'it was nothing'],
    ] as const)
      expect.soft(starts(butter, { amount, unit }), why).toBe('1 serving:spoon, 1 serving:spoon')
  })
})
