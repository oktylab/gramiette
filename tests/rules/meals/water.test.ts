import { describe, expect, it } from 'vitest'
import { volumeMl, waterMl } from '@/rules/meals/water'

type Entry = Parameters<typeof waterMl>[0]

const entry = (values: Partial<Entry>): Entry => ({
  mealSlot: 'lunch',
  name: 'Something',
  amount: 100,
  unit: 'g',
  equivalentQuantity: null,
  equivalentUnit: null,
  nutrients: {},
  ...values,
})

describe('volumeMl', () => {
  it('reads a volume unit, or the ml a serving stands for', () => {
    expect(volumeMl(entry({ amount: 0.5, unit: 'l' }))).toBe(500)
    expect(volumeMl(entry({ amount: 2, unit: 'serving', equivalentQuantity: 500, equivalentUnit: 'ml' }))).toBe(500)
    expect(volumeMl(entry({ amount: 2, unit: 'serving', equivalentQuantity: 500, equivalentUnit: 'g' }))).toBe(0)
  })
})

describe('waterMl', () => {
  it('counts nothing with alcohol in it', () => {
    expect(waterMl(entry({ amount: 200, unit: 'ml', nutrients: { alcohol: 20 } }))).toBe(0)
  })

  it('takes what holds more than 1.5 kcal per ml for no drink, but under Drinks', () => {
    const thick = { amount: 100, unit: 'ml', nutrients: { energy: 151 } }
    expect(waterMl(entry({ ...thick, nutrients: { energy: 150 } }))).toBe(100)
    expect(waterMl(entry(thick))).toBe(0)
    expect(waterMl(entry({ ...thick, mealSlot: 'drinks' }))).toBe(100)
  })

  it.each([
    [{ name: 'Thé glacé pêche' }, 100],
    [{ name: 'Yuzu Zero', servingLabels: '1 can (25 cl)' }, 100],
    [{ name: 'Yuzu Zero', snapshot: { servings: [{ label: '1 can' }, { label: '8 fl oz' }] } }, 100],
    [{ name: 'Iced tea', amount: 0.5, unit: 'kg' }, 500],
    [{ name: 'Iced tea', amount: 2, unit: 'serving', equivalentQuantity: 660, equivalentUnit: 'g' }, 660],
    [{ name: 'Rice' }, 0],
  ])('takes a gram for a millilitre when the name or a portion tells a drink: %o', (values, ml) => {
    expect(waterMl(entry(values))).toBe(ml)
  })
})
