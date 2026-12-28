import { describe, expect, it } from 'vitest'
import { amountUnits, amountUnitWord } from '@/features/supplements/label/amountUnits'
import { blankLabel, blankRow, type LabelRow } from '@/features/supplements/label/label'
import { labelInput } from '@/features/supplements/label/labelInput'
import { translator } from '@/i18n'
import { towardsLimit, towardsNeed } from '@/rules/nutrients/forms'
import { labelLine } from '@/rules/supplements/labelLine'

const FOLIC_ACID: LabelRow = { ...blankRow(), name: 'Folic acid', amount: 680, nutrient: 'vitamin_b9' }

describe('the units of an amount on a label', () => {
  it('has folate equivalents for folate alone', () => {
    expect(amountUnits(FOLIC_ACID)).toEqual(['mg', 'µg', 'g', 'IU', 'kcal', 'µg DFE'])
    expect(amountUnits({ nutrient: 'zinc', unit: 'mg' })).toEqual(['mg', 'µg', 'g', 'IU', 'kcal'])
  })

  it('shows a unit that is chosen already, whatever it is', () => {
    expect(amountUnits({ nutrient: 'zinc', unit: 'mcg' })).toContain('mcg')
  })

  it('is written as on labels of the language', () => {
    expect(amountUnitWord('µg DFE', translator('en'))).toBe('µg DFE')
    expect(amountUnitWord('mcg DFE', translator('fr'))).toBe('mcg EFA')
    expect(amountUnitWord('mg', translator('fr'))).toBe('mg')
  })

  // FDA example 4: 400 µg of folic acid are 680 µg DFE.
  it.each([
    [680, 'µg DFE', 680, 400],
    [400, 'µg', 680, 400],
  ])('%d %s of folic acid', (amount, unit, need, limit) => {
    const { ingredients } = labelInput({ ...blankLabel(), rows: [{ ...FOLIC_ACID, amount, unit }] }, 1)
    const lines = ingredients.map(labelLine)
    expect(towardsNeed(lines, 'vitamin_b9', amount)).toBe(need)
    expect(towardsLimit(lines, 'vitamin_b9', amount, 'folic_acid')).toBe(limit)
  })
})
