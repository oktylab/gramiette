import { describe, expect, it } from 'vitest'
import { SupplementInput } from '@/contracts/supplements'
import { blankLabel, blankRow } from '@/features/supplements/label/label'
import { labelInput } from '@/features/supplements/label/labelInput'

describe('the label that is sent', () => {
  it('leaves out empty rows and fields', () => {
    const rows = [blankRow(), { ...blankRow(), name: ' Zinc ', nutrient: 'zinc' as const }]
    const input = labelInput({ ...blankLabel(), name: ' Zinc ', weight: 0, rows }, 1)
    expect(input).toMatchObject({ name: 'Zinc', brand: null, barcode: null, servingWeightG: null })
    expect(input.ingredients).toEqual([
      { name: 'Zinc', amount: null, unit: null, amountBasis: 'nutrient', nutrientCode: 'zinc', compoundId: null },
    ])
    expect(SupplementInput.safeParse(input).success).toBe(true)
  })

  it('names a chemical form only when the amount is one', () => {
    const row = { ...blankRow(), name: 'Zinc oxide', amount: 10, compound: 'zinc_oxide' }
    const [asForm] = labelInput({ ...blankLabel(), rows: [{ ...row, basis: 'compound' }] }, 1).ingredients
    const asPlant = labelInput({ ...blankLabel(), rows: [{ ...row, basis: 'ingredient' }] }, 1).ingredients.at(0)
    expect(asForm).toMatchObject({ amount: 10, unit: 'mg', compoundId: 'zinc_oxide' })
    expect(asPlant?.compoundId).toBeNull()
  })
})
