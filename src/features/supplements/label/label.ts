import type { Compound, Supplement } from '@/contracts/supplements'
import { isNutrientCode, type NutrientCode } from '@/domain/nutrients'
import type { SupplementCategory } from '@/domain/supplementCategories'
import type { AmountBasis, SupplementForm } from '@/domain/supplements'

export interface LabelRow {
  key: string
  name: string
  amount: number | null
  unit: string
  basis: AmountBasis
  /** empty: not chosen yet */
  nutrient: NutrientCode | ''
  /** the id of a chemical form; empty for one the app does not know */
  compound: string
  /** what the label adds to the name, "as folic acid"; not for a chemical form the app knows */
  form: string | undefined
  /** chosen by hand: typing the name no longer changes it */
  set: boolean
}

// A supplement while its label is being copied.
export interface Label {
  name: string
  brand: string
  category: SupplementCategory
  form: SupplementForm
  /** of one serving, in `unit` */
  quantity: number | null
  unit: string
  /** g */
  weight: number | null
  perPack: number | null
  barcode: string
  rows: LabelRow[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function blankRow(): LabelRow {
  return {
    key: crypto.randomUUID(),
    name: '',
    amount: null,
    unit: 'mg',
    basis: 'nutrient',
    nutrient: '',
    compound: '',
    form: undefined,
    set: false,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function blankLabel(barcode = ''): Label {
  return {
    name: '',
    brand: '',
    category: 'other',
    form: 'capsule',
    quantity: 1,
    unit: 'capsule',
    weight: null,
    perPack: null,
    barcode,
    rows: [],
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function labelOf(supplement: Supplement, compounds: Compound[]): Label {
  return {
    name: supplement.name,
    brand: supplement.brand ?? '',
    category: supplement.category,
    form: supplement.form,
    quantity: supplement.servingQuantity,
    unit: supplement.servingUnit,
    weight: supplement.servingWeightG,
    perPack: supplement.servingsPerContainer,
    barcode: supplement.barcode ?? '',
    rows: supplement.ingredients.map((line) => rowOf(line, compounds)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rowOf(line: Supplement['ingredients'][number], compounds: Compound[]): LabelRow {
  const { name, amount, unit, amountBasis, nutrientCode, form } = line
  const isNutrient = amountBasis === 'nutrient' && nutrientCode !== null && isNutrientCode(nutrientCode)
  // a chemical form is kept by its name
  const compound = amountBasis === 'compound' ? compounds.find((known) => known.name === form) : undefined
  return {
    key: crypto.randomUUID(),
    name,
    amount,
    unit: unit ?? 'mg',
    basis: amountBasis,
    nutrient: isNutrient ? nutrientCode : '',
    compound: compound?.id ?? '',
    form: compound ? undefined : (form ?? undefined),
    set: true,
  }
}
