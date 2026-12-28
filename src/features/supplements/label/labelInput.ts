import type { SupplementInput } from '@/contracts/supplements'
import { filled } from '@/domain/typedText'
import type { Label, LabelRow } from './label'

type Line = SupplementInput['ingredients'][number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What is sent. A row without a name and a field without a value are left out.
export function labelInput(label: Label, servingQuantity: number): SupplementInput {
  const { category, form, rows } = label
  return {
    ...{ name: label.name.trim(), brand: filled(label.brand), barcode: filled(label.barcode), category, form },
    ...{ servingQuantity, servingUnit: filled(label.unit) ?? 'serving' },
    ...{ servingWeightG: label.weight || null, servingsPerContainer: label.perPack || null },
    ingredients: rows.flatMap((row) => lineOf(row) ?? []),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lineOf({ name, amount, unit, form, basis, nutrient, compound }: LabelRow): Line | null {
  const printed = filled(name)
  if (!printed) return null
  return {
    name: printed,
    amount,
    unit: amount === null ? null : unit,
    form,
    amountBasis: basis,
    nutrientCode: basis === 'nutrient' ? nutrient || null : null,
    compoundId: basis === 'compound' ? compound || null : null,
  }
}
