import type { Compound } from '@/contracts/supplements'
import type { LabelRow } from './label'

const WEIGHTS = ['g', 'mg', 'µg']

export interface NutrientIn {
  amount: number
  unit: string
  nutrient: Compound['nutrient']
}

// What is in the weight of a chemical form. Shown while typing; what counts is worked out again when it is saved.
export function nutrientIn({ basis, amount, unit, compound }: LabelRow, compounds: Compound[]): NutrientIn | null {
  const form = basis === 'compound' ? compounds.find((known) => known.id === compound) : undefined
  if (!form || !amount || !WEIGHTS.includes(unit)) return null
  return { amount: amount * form.fraction, unit, nutrient: form.nutrient }
}
