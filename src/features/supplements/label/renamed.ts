import type { Compound } from '@/contracts/supplements'
import type { T } from '@/i18n'
import { guessCompound } from './guessCompound'
import { guessNutrient } from './guessNutrient'
import type { LabelRow } from './label'

// The row under another name, with what that name most likely means.
export function renamed(row: LabelRow, name: string, compounds: Compound[], t: T): LabelRow {
  if (row.set) return { ...row, name }
  const compound = guessCompound(name, compounds)
  if (compound) return { ...row, name, basis: 'compound', compound: compound.id, nutrient: '' }
  const nutrient = guessNutrient(name, t)
  const basis = nutrient || !name.trim() ? 'nutrient' : 'ingredient'
  return { ...row, name, basis, nutrient: nutrient ?? '', compound: '' }
}
