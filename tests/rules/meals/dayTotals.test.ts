import { describe, expect, it } from 'vitest'
import { totalsOf, withSupplements } from '@/rules/meals/dayTotals'

describe('withSupplements', () => {
  const food = totalsOf([
    { nutrients: { energy: 500, iron: 4 }, nutrientFlags: {} },
    { nutrients: { energy: 300 }, nutrientFlags: {} },
  ])
  const pill = totalsOf([{ nutrients: { iron: 14, zinc: 10 }, nutrientFlags: {} }])

  it('adds what the supplements bring', () => {
    expect(withSupplements(food, pill).totals).toEqual({ energy: 800, iron: 18, zinc: 10 })
  })

  it('keeps the gaps of the food alone', () => {
    const { flags, missing, count } = withSupplements(food, pill)
    expect({ flags, missing, count }).toEqual({ flags: { iron: 'partial' }, missing: { iron: 1 }, count: 2 })
  })
})
