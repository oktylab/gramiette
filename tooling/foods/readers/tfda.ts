import type { NutrientValues } from '@/shared/schemas/nutrients/nutrientMap'
import { TFDA } from '../config/tfda'
import type { PackedFood } from '../schemas/packedFood'
import { readValues } from './columns'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function valuesOfTfda({ values }: PackedFood): NutrientValues {
  const [, column = ''] = TFDA.columns.energy ?? []
  const energy = values[column] ?? values[TFDA.energyInstead]
  const { nutrients, flags } = readValues(TFDA.columns, energy ? { ...values, [column]: energy } : values)
  const forms = TFDA.vitaminK.flatMap((form) => (values[form] === undefined ? [] : Number(values[form])))
  if (forms.length) nutrients.vitamin_k = forms.reduce((sum, form) => sum + form, 0)
  if (forms.length && forms.length < TFDA.vitaminK.length) flags.vitamin_k = 'partial'
  return { nutrients, flags }
}
