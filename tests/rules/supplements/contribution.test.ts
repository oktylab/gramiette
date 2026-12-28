import { describe, expect, it } from 'vitest'
import { supplementContribution } from '@/rules/supplements/contribution'

type Line = Parameters<typeof supplementContribution>[0]['ingredients'][number]

const iron = (elementalAmount: number | null, more: Partial<Line> = {}): Line => ({
  nutrientCode: 'iron',
  elementalAmount,
  elementalSource: 'declared',
  amountBasis: 'nutrient',
  ...more,
})
const FUMARATE = iron(13.8, { elementalSource: 'calculated', amountBasis: 'compound' })
const NOTHING = { nutrients: {}, flags: {} }

const adds = (servings: number, ...ingredients: Line[]): ReturnType<typeof supplementContribution> =>
  supplementContribution({ ingredients }, servings)

describe('what a supplement adds to a day', () => {
  it('grows with the servings', () => {
    const vitaminC = iron(60, { nutrientCode: 'vitamin_c' })
    expect(adds(1.5, iron(14), vitaminC)).toEqual({ nutrients: { iron: 21, vitamin_c: 90 }, flags: {} })
  })

  it('is nothing for a line without a known amount, and for one about no nutrient', () => {
    expect(adds(1, iron(null))).toEqual(NOTHING)
    expect(adds(1, iron(500, { nutrientCode: null, amountBasis: 'ingredient' }))).toEqual(NOTHING)
  })

  it('says when an amount comes from a formula', () => {
    expect(adds(1, FUMARATE)).toEqual({ nutrients: { iron: 13.8 }, flags: { iron: 'calculated' } })
  })

  it('counts a nutrient once when its compound stands on the label too, in any order', () => {
    const once = { nutrients: { iron: 14 }, flags: {} }
    expect(adds(1, FUMARATE, iron(14))).toEqual(once)
    expect(adds(1, iron(14), FUMARATE)).toEqual(once)
  })

  it('takes the larger of two lines for the same nutrient, which is the total with the other in it', () => {
    expect(adds(1, iron(4), iron(18)).nutrients).toEqual({ iron: 18 })
  })
})
