import { describe, expect, it } from 'vitest'
import type { Portion, Serving } from '@/domain/food'
import { defaultAmount } from '@/rules/foods/defaultAmount'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

const start = (food: Partial<NutritionBasis>, imperial = false): Portion =>
  defaultAmount({ basisUnit: 'g', nutrients: {}, ...food }, imperial)

const inGrams = (id: string, label: string, quantity: number): Serving => ({ id, label, quantity, unit: 'g' })
const inMl = (id: string, label: string, quantity: number): Serving => ({ id, label, quantity, unit: 'ml' })

describe('a food nobody logged yet', () => {
  it.each([
    [{}, { amount: 100, unit: 'g' }, { amount: 3.5, unit: 'oz' }],
    [{ basisUnit: 'ml' as const }, { amount: 100, unit: 'ml' }, { amount: 8, unit: 'fl_oz' }],
  ])('starts at a round amount of what it is measured in: %j', (food, metric, imperial) => {
    expect(start(food)).toEqual(metric)
    expect(start(food, true)).toEqual(imperial)
  })

  it('is weighed whatever cup or reference a national table has for it', () => {
    const lentils = { servings: [inGrams('p2', '1 cup, dry', 192), inGrams('p3', '1 reference serving', 35)] }
    expect(start(lentils)).toEqual({ amount: 100, unit: 'g' })
    expect(start({ ...lentils, defaultServingId: 'p2' })).toEqual({ amount: 100, unit: 'g' })
    // called that by a product too
    const crisps = { servings: [inGrams('off', '1 reference serving', 28)], defaultServingId: 'off' }
    expect(start(crisps)).toEqual({ amount: 100, unit: 'g' })
  })

  it('is counted when the table counts it', () => {
    const fig = { servings: [inGrams('p1', '1 cup, sliced', 170), inGrams('p7', '1 large fig', 64)] }
    expect(start(fig)).toEqual({ amount: 1, unit: 'serving:p7' })
    expect(start(fig, true)).toEqual({ amount: 1, unit: 'serving:p7' })
  })
})

describe('a food with a label', () => {
  it('starts at the serving that the label names', () => {
    const wafer = { servings: [inGrams('pack', '2 wafers', 25)], defaultServingId: 'pack' }
    expect(start(wafer)).toEqual({ amount: 1, unit: 'serving:pack' })
  })

  it('starts at the amount when the label names nothing else', () => {
    const syrup = { basisUnit: 'ml' as const, servings: [inMl('pack', '12,5 cl', 124.6)], defaultServingId: 'pack' }
    expect(start(syrup)).toEqual({ amount: 125, unit: 'ml' })
    // nobody counts ounces in millilitres
    expect(start(syrup, true)).toEqual({ amount: 1, unit: 'serving:pack' })
  })

  it('starts at one serving when it states no weight, whatever that is called', () => {
    const sachet: Serving = { id: 's1', label: '1 sachet', quantity: 1, unit: 'serving' }
    expect(start({ basisUnit: 'serving', servings: [sachet] })).toEqual({ amount: 1, unit: 'serving:s1' })
  })
})

describe('a pack', () => {
  const bottle = (quantity: number, imperial = false): Portion =>
    start({ basisUnit: 'ml', packageQuantity: { quantity, unit: 'ml' } }, imperial)

  it('of a drink is drunk whole up to half a litre', () => {
    expect(bottle(249.6)).toEqual({ amount: 250, unit: 'ml' })
    expect(bottle(500)).toEqual({ amount: 500, unit: 'ml' })
    expect(bottle(750)).toEqual({ amount: 100, unit: 'ml' })
    expect(bottle(355, true)).toEqual({ amount: 1, unit: 'package' })
  })

  it('of food is not eaten whole', () => {
    expect(start({ packageQuantity: { quantity: 90, unit: 'g' } })).toEqual({ amount: 100, unit: 'g' })
  })
})
