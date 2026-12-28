import { describe, expect, it } from 'vitest'
import { type Supplement, type SupplementInput, supplements } from '@/contracts/supplements'
import { labelOf } from '@/features/supplements/label/label'
import { labelInput } from '@/features/supplements/label/labelInput'
import { towardsNeed } from '@/rules/nutrients/forms'
import { nutrientLine, typedIn } from '../../../builders/supplements'
import { openApp } from '../../../support/openApp'

// Opened in the form and saved without a change.
describe('a label that is edited', () => {
  const app = openApp()

  async function savedAgain(line: SupplementInput['ingredients'][number]): Promise<Supplement['ingredients']> {
    const { items } = await app.ask(supplements.compounds, {})
    const { supplement } = await app.ask(supplements.save, { body: typedIn('Tablet', [line]) })
    const body = labelInput(labelOf(supplement, items), supplement.servingQuantity)
    const changed = await app.ask(supplements.update, { params: { id: supplement.id }, body })
    return changed.supplement.ingredients
  }

  it('keeps the form of a vitamin, which decides what it counts for', async () => {
    const rows = await savedAgain(
      nutrientLine('vitamin_b9', 400, { name: 'Folate', unit: 'µg', form: 'as folic acid' }),
    )
    expect(rows).toMatchObject([{ name: 'Folate', form: 'as folic acid' }])
    // 400 x 1.7
    expect(towardsNeed(rows, 'vitamin_b9', 400)).toBe(680)
  })

  it('keeps the form of a line that is no nutrient', async () => {
    const root = {
      name: 'Ashwagandha',
      amount: 300,
      unit: 'mg',
      form: 'root extract',
      amountBasis: 'ingredient',
    } as const
    expect(await savedAgain(root)).toMatchObject([root])
  })

  it('keeps a chemical form by its choice', async () => {
    const oxide = { name: 'Zinc', amount: 10, unit: 'mg', amountBasis: 'compound', compoundId: 'zinc_oxide' } as const
    // zinc oxide, ZnO: 65.38 of 81.38 g
    const [zinc] = await savedAgain(oxide)
    expect(zinc).toMatchObject({ amountBasis: 'compound', nutrientCode: 'zinc' })
    expect(zinc?.elementalAmount).toBeCloseTo(8.03, 2)
  })
})
