import type { T } from '@/i18n'
import type { LabelRow } from './label'

const UNITS = ['mg', 'µg', 'g', 'IU', 'kcal']
// Dietary folate equivalents, as US labels state folate (21 CFR 101.9(c)(8)(vii)).
const FOLATE_EQUIVALENTS = 'µg DFE'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the amount of a row can be in; one that is chosen already stays, whatever it is.
export function amountUnits({ nutrient, unit }: Pick<LabelRow, 'nutrient' | 'unit'>): string[] {
  const units = nutrient === 'vitamin_b9' ? [...UNITS, FOLATE_EQUIVALENTS] : UNITS
  return units.includes(unit) ? units : [...units, unit]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A unit in the words of the language: DFE is EFA in French.
export function amountUnitWord(unit: string, t: T): string {
  return unit.replace('DFE', t('supplements.unit.equivalents'))
}
