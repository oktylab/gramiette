import { describe, expect, it } from 'vitest'
import { supplementOf, DsldLabel } from '@/clients/dsld/label'
import type { LabelLine } from '@/domain/supplements'
import { shippedLabel } from '../../builders/supplements'

const line = (id: string, name: string): LabelLine | undefined =>
  shippedLabel(id).ingredients.find((one) => one.name === name)

describe('a label of the NIH', () => {
  it.each([
    ['248640', { name: 'Zinc Picolinate', brand: 'Pure Prescriptions', barcode: '0850021504007', category: 'mineral' }],
    ['248640', { form: 'capsule', servingQuantity: 1, servingUnit: 'capsule', servingsPerContainer: 180 }],
    ['79900', { form: 'powder', servingWeightG: 32.59, servingUnit: 'g', category: 'protein' }],
    ['245197', { form: 'powder', servingWeightG: null, servingUnit: 'tsp', barcode: null, category: 'creatine' }],
    // "Beige Caplet(s)" in a pack that is "Other"
    ['66727', { form: 'other', servingQuantity: 2, servingUnit: 'tablet', servingsPerContainer: null }],
  ])('%s says what the product is and how it is taken', (id, product) => {
    expect(shippedLabel(id)).toMatchObject({ source: 'dsld', sourceId: id, ...product })
  })

  it('states minerals and macros as the nutrient itself, with the form beside it', () => {
    expect(line('248640', 'Zinc')).toMatchObject({
      form: 'Zinc Picolinate',
      nutrientCode: 'zinc',
      elementalAmount: 30,
      elementalSource: 'declared',
    })
    expect(line('79900', 'Protein')).toMatchObject({ unit: 'g', nutrientCode: 'protein', elementalAmount: 25 })
    expect(line('79900', 'Calories')).toMatchObject({ unit: 'kcal', nutrientCode: 'energy', elementalAmount: 115 })
  })

  it('turns IU into a weight only where every form of the vitamin weighs the same', () => {
    expect(line('62813', 'Vitamin D')).toMatchObject({ amount: 2000, unit: 'IU', elementalAmount: 50 })
    expect(line('66727', 'Vitamin A')).toMatchObject({ amount: 5000, unit: 'IU', elementalAmount: null })
  })

  it('keeps what is no nutrient, and what is only named, without an amount of one', () => {
    expect(line('245197', 'Creatine')).toMatchObject({ amountBasis: 'ingredient', amount: 5, elementalAmount: null })
    expect(line('73206', 'Lemon')).toMatchObject({ amountBasis: 'ingredient', amount: null, unit: null })
  })

  it('without a name is none, and what cannot be read costs only itself', () => {
    expect(supplementOf(DsldLabel.parse({ id: 1 }))).toBeNull()
    const odd = DsldLabel.parse({ id: 1, fullName: 'Iron', servingSizes: 'one', ingredientRows: [7, { name: 'Iron' }] })
    expect(supplementOf(odd)).toMatchObject({
      servingQuantity: 1,
      servingUnit: 'serving',
      ingredients: [{ name: 'Iron', amount: null }],
    })
  })
})
