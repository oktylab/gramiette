import { describe, expect, it } from 'vitest'
import { labelLine, type ToldLine } from '@/rules/supplements/labelLine'

// 40.078 of 40.078 + 12.011 + 3 x 15.999 is calcium: 0.40044
const CHALK: ToldLine = {
  name: 'Calcium carbonate',
  amount: 1.25,
  unit: 'g',
  amountBasis: 'compound',
  compoundId: 'calcium_carbonate',
}
const UNKNOWN = { elementalAmount: null, elementalSource: null }

describe('a line of a label', () => {
  it('about a nutrient says how much of it there is, in the unit of the nutrient', () => {
    const iron: ToldLine = { name: ' Iron ', amount: 0.014, unit: 'g', amountBasis: 'nutrient', nutrientCode: 'iron' }
    expect(labelLine(iron)).toEqual({
      name: 'Iron',
      amount: 0.014,
      unit: 'g',
      form: null,
      amountBasis: 'nutrient',
      nutrientCode: 'iron',
      elementalAmount: 14,
      elementalSource: 'declared',
      notes: null,
    })
    // 40 IU of vitamin D are 1 µg
    const inUnits = labelLine({ ...iron, nutrientCode: 'vitamin_d', amount: 800, unit: 'IU' })
    expect(inUnits).toMatchObject({ elementalAmount: 20, elementalSource: 'calculated' })
  })

  it('about a compound counts the nutrient in it, by its formula', () => {
    const line = labelLine(CHALK)
    // 1250 mg x 0.40044
    expect(line.elementalAmount).toBeCloseTo(500.5, 1)
    expect(line).toMatchObject({ nutrientCode: 'calcium', elementalSource: 'calculated', form: 'Calcium carbonate' })
    expect(labelLine({ ...CHALK, form: 'from oyster shells' }).form).toBe('from oyster shells')
  })

  it('trusts what the label says of the nutrient more than the formula', () => {
    const line = labelLine({ ...CHALK, declaredElemental: { amount: 0.48, unit: 'g' } })
    expect(line).toMatchObject({ elementalAmount: 480, elementalSource: 'declared' })
  })

  it.each([
    ['a compound nobody chose', { compoundId: null, nutrientCode: 'calcium' }],
    ['a compound that is not listed', { compoundId: 'calcium_from_the_moon' }],
    ['no amount', { amount: null }],
    ['a unit that is no weight', { unit: 'drops' }],
    ['energy for a unit', { unit: 'kcal' }],
    ['a plant', { amountBasis: 'ingredient' as const }],
  ])('does not guess with %s', (_what, told) => {
    expect(labelLine({ ...CHALK, ...told })).toMatchObject(UNKNOWN)
  })
})
