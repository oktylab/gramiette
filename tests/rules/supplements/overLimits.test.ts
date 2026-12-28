import { describe, expect, it } from 'vitest'
import type { NutrientCode, NutrientMap } from '@/domain/nutrients'
import { type Dose, type OverLimit, overLimits } from '@/rules/supplements/overLimits'
import { dose, limitsOf } from '../../builders/supplements'

const over = (one: Dose, others: Dose[] = [], food: NutrientMap = {}): OverLimit[] =>
  overLimits(one, others, food, limitsOf)

function oneNutrient(
  nutrientCode: NutrientCode,
  amount: number,
  line: { name: string; form?: string; unit: string },
): Dose {
  const ingredients = [{ form: null, ...line, nutrientCode, elementalAmount: amount }]
  return dose({ [nutrientCode]: amount }, { product: { name: 'One', category: 'vitamin', ingredients } })
}

describe('limits', () => {
  it('says nothing up to the limit', () => {
    expect(over(dose({ caffeine: 200 }), [], { caffeine: 200 })).toEqual([])
  })

  it('counts coffee and other supplements with the dose', () => {
    const other = dose({ caffeine: 100 }, { id: 'other' })
    expect(over(dose({ caffeine: 150 }), [other], { caffeine: 200 })).toEqual([
      { kind: 'over_daily_limit', code: 'caffeine', scope: 'total', amount: 450, limit: 400 },
    ])
  })

  it('warns about one dose that is too much at once', () => {
    expect(over(dose({ caffeine: 300 }))).toMatchObject([{ kind: 'over_single_dose', amount: 300, limit: 200 }])
  })

  it('leaves food out where the limit is for supplements only', () => {
    expect(over(dose({ magnesium: 200 }), [], { magnesium: 400 })).toEqual([])
    expect(over(dose({ magnesium: 300 }))).toMatchObject([{ kind: 'over_daily_limit', amount: 300 }])
  })

  it('does not count planned doses, or ones left out of the totals', () => {
    expect(over(dose({ caffeine: 150 }), [dose({ caffeine: 400 }, { counts: false })])).toEqual([])
  })

  it('counts retinol but never carotene, and does not guess an unstated form', () => {
    const a = (form?: string): Dose => oneNutrient('vitamin_a', 4000, { name: 'Vitamin A', form, unit: 'µg' })
    expect(over(a('as retinyl palmitate'))).toMatchObject([{ code: 'vitamin_a', amount: 4000 }])
    expect(over(a('as beta-carotene'))).toEqual([])
    expect(over(a())).toEqual([])
  })

  it('turns folate in food equivalents back into folic acid', () => {
    const b9 = (amount: number, name = 'Folic acid', unit = 'mcg DFE'): Dose =>
      oneNutrient('vitamin_b9', amount, { name, unit })
    expect(over(b9(1360))).toEqual([])
    expect(over(b9(2040))).toMatchObject([{ amount: 1200, limit: 1000 }])
    expect(over(b9(1100, 'L-methylfolate', 'mcg'))).toMatchObject([{ amount: 1100 }])
    expect(over(b9(2040, 'Folate from spinach'))).toEqual([])
  })

  it('does not blame a trace for a day that food took past the limit', () => {
    expect(over(dose({ caffeine: 5 }), [], { caffeine: 500 })).toEqual([])
  })

  it('says nothing about a nutrient without a limit', () => {
    expect(over(dose({ creatine: 40 }))).toEqual([])
  })
})
