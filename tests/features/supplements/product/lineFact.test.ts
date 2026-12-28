import { describe, expect, it } from 'vitest'
import { type LabelLine, lineFact } from '@/features/supplements/product/lineFact'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'

const words = {
  t: translator('en'),
  fmt: makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' }),
}
// so that a share is easy to work out
const needs = { magnesium: 400 }
const line = (facts: Partial<LabelLine>): LabelLine => ({
  id: 'one',
  position: 0,
  name: 'Magnesium',
  amount: 100,
  unit: 'mg',
  form: null,
  amountBasis: 'nutrient',
  nutrientCode: 'magnesium',
  elementalAmount: 100,
  elementalSource: 'declared',
  notes: null,
  ...facts,
})

describe('what a line of a label comes to', () => {
  it('is a share of a day, for all servings', () => {
    expect(lineFact(line({}), 1, needs, words)).toBe('25 % of a day')
    expect(lineFact(line({}), 2, needs, words)).toBe('50 % of a day')
  })

  it('is the nutrient in the weight of a chemical form, with ~ when it was worked out', () => {
    const citrate = line({ amount: 1000, amountBasis: 'compound', elementalAmount: 160, elementalSource: 'calculated' })
    expect(lineFact(citrate, 1, needs, words)).toBe('~160 mg magnesium, 40 % of a day')
  })

  it('says nothing of a day for what nobody has a need of, and until the needs are there', () => {
    expect(lineFact(line({ nutrientCode: 'creatine' }), 1, needs, words)).toBeUndefined()
    expect(lineFact(line({}), 1, {}, words)).toBeUndefined()
  })

  it('says what is not counted', () => {
    const plant = line({ amountBasis: 'ingredient', nutrientCode: null, elementalAmount: null })
    expect(lineFact(plant, 1, needs, words)).toBe('Not counted')
    const unknown = line({ amountBasis: 'compound', elementalAmount: null })
    expect(lineFact(unknown, 1, needs, words)).toBe('Weight of the form, not counted')
  })
})
