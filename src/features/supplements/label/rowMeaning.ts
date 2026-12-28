import type { Compound } from '@/contracts/supplements'
import type { T } from '@/i18n'
import type { LabelRow } from './label'

// What a row counts as.
export function rowMeaning({ basis, nutrient, compound }: LabelRow, compounds: Compound[], t: T): string {
  if (basis === 'ingredient') return t('supplements.notCounted')
  if (basis === 'nutrient') return nutrient ? t(`nutrient.${nutrient}`) : t('supplements.chooseNutrient')
  const form = compounds.find((known) => known.id === compound)
  return form ? t(`nutrient.${form.nutrient}`) : t('supplements.noElement')
}
