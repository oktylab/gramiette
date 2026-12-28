import { MACROS } from '@/config/energy/macros'
import type { ReadyEnergy } from '@/contracts/energy'
import type { TargetReasons } from '@/domain/targetReasons'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { type TargetField, unitOf } from './targetFields'

interface Words {
  t: T
  fmt: Fmt
}

// targets go in steps of ten
const SAME_KCAL = 10

const percent = (share: number): number => Math.round(share * 100)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How a target came about, in one line with its figures. One that the rules would set otherwise by now, or that the person
// typed, says what they give.
export function targetWhy(
  field: TargetField,
  value: number | undefined,
  energy: ReadyEnergy,
  words: Words,
): string | null {
  const { t, fmt } = words
  if (value === undefined) return null
  const ruled = field === 'energy' ? energy.advice.plan.target : energy.ruled.targets[field]
  if (ruled === undefined) return null
  if (ruled !== value) {
    const { unit, shown } = unitOf(field, fmt)
    return t('you.target.ruled.why', { v: `${fmt.num(shown(ruled), 0)} ${unit}` })
  }
  return field === 'energy' ? energyWhy(value, energy, words) : reasonOf(field, energy, words)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function reasonOf(field: TargetField, energy: ReadyEnergy, words: Words): string | null {
  const { t, fmt } = words
  const { protein, fat, fibre, water } = energy.ruled.reasons
  if (field === 'protein') return proteinWhy(protein, words)
  if (field === 'fat') return fatWhy(fat, words)
  if (field === 'water') return waterWhy(water, words)
  if (field === 'carbohydrate') return t('you.target.carbohydrate.why')
  if (field === 'saturatedFat') return t('you.target.saturated.why', { pct: percent(MACROS.saturatedMost) })
  if (field !== 'fibre') return null
  return fibre.by === 'energy'
    ? t('you.target.fibre.why', { g: MACROS.fibrePer1000, kcal: fmt.energy(1000) })
    : t(`you.target.fibre.${fibre.by}.why`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function energyWhy(kcal: number, { burn }: ReadyEnergy, { t, fmt }: Words): string {
  const change = Math.round(kcal - burn.maintenance)
  if (Math.abs(change) < SAME_KCAL) return t('you.target.energy.why')
  const figures = { burn: fmt.energy(burn.maintenance), kcal: fmt.energyNum(Math.abs(change)) }
  return t(change < 0 ? 'you.target.energy.less.why' : 'you.target.energy.more.why', figures)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function proteinWhy({ by, basis, trains, perKg, kg }: TargetReasons['protein'], words: Words): string {
  const { t } = words
  if (by === 'room') return t('you.target.room.why')
  const figures = { rate: gramsPer(perKg, words), kg: kilos(kg, words) }
  if (by === 'least') return t('you.target.protein.least.why', figures)
  return t(`you.target.protein.${basis}${trains ? '.trains' : ''}.why`, figures)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fatWhy({ by, perKg, kg }: TargetReasons['fat'], words: Words): string {
  const { t } = words
  if (by === 'room') return t('you.target.room.why')
  if (by === 'rate') return t('you.target.fat.why', { rate: gramsPer(perKg, words), kg: kilos(kg, words) })
  return t(`you.target.fat.${by}.why`, { pct: percent(by === 'least' ? MACROS.fatLeast : MACROS.fatMost) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function waterWhy({ by, perKg, kg, training }: TargetReasons['water'], words: Words): string {
  const { t, fmt } = words
  const more = `${fmt.num(fmt.fromMl(training), 0)} ${fmt.volumeUnit}`
  const base = by === 'least' ? 'you.target.water.least' : 'you.target.water'
  const perUnit = perKg / fmt.toMl(1) / fmt.weightValue(1)
  const rate = `${fmt.num(perUnit, perUnit < 1 ? 2 : 0)} ${fmt.volumeUnit}/${fmt.weightUnit}`
  return t(training > 0 ? `${base}.trains.why` : `${base}.why`, { rate, kg: kilos(kg, words), more })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "2.6 g/kg", or for each pound of who weighs in pounds.
function gramsPer(perKg: number, { fmt }: Pick<Words, 'fmt'>): string {
  return `${fmt.num(perKg / fmt.weightValue(1), fmt.weightUnit === 'kg' ? 1 : 2)} g/${fmt.weightUnit}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function kilos(kg: number, { fmt }: Pick<Words, 'fmt'>): string {
  return `${fmt.num(fmt.weightValue(kg), 0)} ${fmt.weightUnit}`
}
