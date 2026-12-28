import type { SupplementSnapshot } from '@/domain/supplements'

type Labelled = Omit<SupplementSnapshot, 'supplementId'> & { id: string }

// A supplement as an intake keeps it, so a later change of the label rewrites no day.
export function snapshotOf(supplement: Labelled): SupplementSnapshot {
  return {
    supplementId: supplement.id,
    brand: supplement.brand,
    name: supplement.name,
    category: supplement.category,
    servingQuantity: supplement.servingQuantity,
    servingUnit: supplement.servingUnit,
    servingWeightG: supplement.servingWeightG,
    barcode: supplement.barcode,
    source: supplement.source,
    license: supplement.license,
    ingredients: supplement.ingredients.map((line) => ({
      name: line.name,
      amount: line.amount,
      unit: line.unit,
      form: line.form,
      amountBasis: line.amountBasis,
      nutrientCode: line.nutrientCode,
      elementalAmount: line.elementalAmount,
      elementalSource: line.elementalSource,
    })),
  }
}
