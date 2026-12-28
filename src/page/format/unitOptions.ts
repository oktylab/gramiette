import type { Serving } from '@/domain/food'
import { tenths } from '@/domain/numbers'
import type { T } from '@/i18n'
import { isMeasure } from '@/rules/foods/portionLabel'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import { unitWord } from './portionWords'

export interface UnitOption {
  value: string
  label: string
}

const WEIGHTS = { metric: ['g', 'kg', 'oz'], imperial: ['oz', 'lb', 'g'] }
const VOLUMES = {
  metric: ['ml', 'l', 'cup', 'tbsp', 'tsp', 'fl_oz'],
  imperial: ['fl_oz', 'cup', 'tbsp', 'tsp', 'ml'],
}
const SPOKEN: Partial<Record<string, Partial<Record<string, string>>>> = {
  en: { fl_oz: 'fl oz' },
  fr: { fl_oz: 'fl oz', tbsp: 'c. à s.', tsp: 'c. à c.', cup: 'tasse' },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The units a food can be logged in, the likely ones first.
export function unitOptions(basis: NutritionBasis, t: T, imperial: boolean): UnitOption[] {
  const system = imperial ? 'imperial' : 'metric'
  const spoken = SPOKEN[t('meta.locale')] ?? {}
  const optionsOf = (units: string[]): UnitOption[] =>
    units.map((unit) => ({ value: unit, label: spoken[unit] ?? unit }))
  const weights = canMeasure(basis, 'g') ? optionsOf(WEIGHTS[system]) : []
  const volumes = canMeasure(basis, 'ml') ? optionsOf(VOLUMES[system]) : []
  const counted = [...(basis.servings ?? []).map((serving) => ofServing(serving, t)), ...ofPackage(basis, t)]
  if (basis.basisUnit === 'serving') return [...counted, ...weights, ...volumes]
  return basis.basisUnit === 'ml' ? [...volumes, ...weights, ...counted] : [...weights, ...volumes, ...counted]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function canMeasure({ basisUnit, density, servings = [] }: NutritionBasis, unit: 'g' | 'ml'): boolean {
  if (basisUnit === unit) return true
  return basisUnit === 'serving' ? servings.some((serving) => serving.unit === unit) : Boolean(density)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofServing({ id, label, quantity, unit }: Serving, t: T): UnitOption {
  const value = `serving:${id}`
  if (unit === 'serving') return { value, label: unitWord(label, t) }
  const size = `${tenths(quantity)} ${unit}`
  return { value, label: isMeasure(label) ? size : `${unitWord(label, t)} (${size})` }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofPackage({ packageQuantity: pack }: NutritionBasis, t: T): UnitOption[] {
  if (!pack) return []
  return [{ value: 'package', label: `${t('food.packageUnit')} (${tenths(pack.quantity)} ${pack.unit})` }]
}
