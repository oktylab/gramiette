import { describe, expect, it } from 'vitest'
import type { SupplementSnapshot } from '@/domain/supplements'
import { amountsOf } from '@/rules/nutrients/amounts'
import { towardsNeed } from '@/rules/nutrients/forms'
import { ownReference, type Standard } from '@/rules/nutrients/ownReference'
import { supplementContribution } from '@/rules/supplements/contribution'
import { labelLine } from '@/rules/supplements/labelLine'

type Ingredient = SupplementSnapshot['ingredients'][number]

const PREGNANT: Standard = {
  person: { sex: 'female', age: 30, lifeStage: 'pregnant2' },
  system: 'efsa',
  chosen: {},
}

const folate = (name: string, amount: number, unit: string, form: string | null = null): Ingredient =>
  labelLine({ name, amount, unit, form, amountBasis: 'nutrient', nutrientCode: 'vitamin_b9' })

const need = ownReference('vitamin_b9', PREGNANT)?.reference.value ?? NaN
const percent = (amount: number): number => Math.round((amount / need) * 100)

const onLabel = (row: Ingredient): number => percent(towardsNeed([row], 'vitamin_b9', row.elementalAmount ?? NaN))

function onPage(ingredients: Ingredient[]): (number | undefined)[] {
  const { nutrients } = supplementContribution({ ingredients }, 1)
  const doses = [{ date: '2026-10-01', nutrients, snapshot: { name: 'Tablet', ingredients } }]
  return amountsOf('vitamin_b9', { foods: [], doses }).doses.map(({ value }) => percent(value))
}

// She needs 600 µg of folate equivalents a day; folic acid and methylfolate count 1.7 times.
describe('the share of the day on a folate label is what the Nutrients page counts', () => {
  it.each([
    ['400 µg folic acid, 680 of 600', folate('Folic acid', 400, 'µg'), 113],
    ['the same tablet stated in equivalents', folate('Folate', 680, 'mcg DFE', 'Folic Acid'), 113],
    ['200 µg methylfolate, 340 of 600', folate('Folate', 200, 'µg', '5-MTHF'), 57],
    ['methylfolate stated in equivalents', folate('Folate', 340, 'mcg DFE', 'L-Methylfolate'), 57],
    ['folate that names no form, 400 of 600', folate('Folate', 400, 'µg'), 67],
  ])('%s', (_, row, share) => {
    expect(onLabel(row)).toBe(share)
    expect(onPage([row])).toEqual([share])
  })

  it('a label with a folate row and the folic acid in it counts once', () => {
    const rows = [folate('Folate', 680, 'mcg DFE'), folate('Folic acid', 400, 'mcg')]
    expect(rows.map(onLabel)).toEqual([113, 113])
    expect(onPage(rows)).toEqual([113])
  })
})
