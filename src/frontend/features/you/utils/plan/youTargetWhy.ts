import { MACROS } from '@/shared/config/energy/macros'
import type { Burn } from '@/shared/schemas/energy/energy'
import type { TargetReasons } from '@/shared/schemas/energy/targets'
import type { YouWords } from '@/frontend/features/you/schemas/youSettings'
import type { YouTargetField } from './youTargetField'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function targetWhy(
  field: YouTargetField,
  value: number | undefined,
  { reasons, burn }: { reasons: TargetReasons; burn: Burn },
  words: YouWords,
): string | null {
  const { t, fmt } = words
  const { protein, fat, fibre, water } = reasons
  if (value === undefined) return null
  if (field === 'energy') return energyWhy(value, burn, words)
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
export function kilos(kg: number, { fmt }: Pick<YouWords, 'fmt'>): string {
  return `${fmt.num(fmt.weightValue(kg), 0)} ${fmt.weightUnit}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function energyWhy(kcal: number, burn: Burn, { t, fmt }: YouWords): string {
  const change = Math.round(kcal - burn.maintenance)
  if (Math.abs(change) < 10) return t('you.target.energy.why')
  const figures = { burn: fmt.energy(burn.maintenance), kcal: fmt.energyNum(Math.abs(change)) }
  return t(change < 0 ? 'you.target.energy.less.why' : 'you.target.energy.more.why', figures)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function proteinWhy({ by, basis, trains, perKg, kg }: TargetReasons['protein'], words: YouWords): string {
  const { t } = words
  if (by === 'room') return t('you.target.room.why')
  const figures = { rate: gramsPer(perKg, words), kg: kilos(kg, words) }
  if (by === 'least') return t('you.target.protein.least.why', figures)
  return t(`you.target.protein.${basis}${trains ? '.trains' : ''}.why`, figures)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fatWhy({ by, perKg, kg }: TargetReasons['fat'], words: YouWords): string {
  const { t } = words
  if (by === 'room') return t('you.target.room.why')
  if (by === 'rate') return t('you.target.fat.why', { rate: gramsPer(perKg, words), kg: kilos(kg, words) })
  return t(`you.target.fat.${by}.why`, { pct: percent(by === 'least' ? MACROS.fatLeast : MACROS.fatMost) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function waterWhy({ by, perKg, kg, training }: TargetReasons['water'], words: YouWords): string {
  const { t, fmt } = words
  const more = `${fmt.num(fmt.fromMl(training), 0)} ${fmt.volumeUnit}`
  const base = by === 'least' ? 'you.target.water.least' : 'you.target.water'
  const perUnit = perKg / fmt.toMl(1) / fmt.weightValue(1)
  const rate = `${fmt.num(perUnit, perUnit < 1 ? 2 : 0)} ${fmt.volumeUnit}/${fmt.weightUnit}`
  return t(training > 0 ? `${base}.trains.why` : `${base}.why`, { rate, kg: kilos(kg, words), more })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function gramsPer(perKg: number, { fmt }: Pick<YouWords, 'fmt'>): string {
  return `${fmt.num(perKg / fmt.weightValue(1), fmt.weightUnit === 'kg' ? 1 : 2)} g/${fmt.weightUnit}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function percent(share: number): number {
  return Math.round(share * 100)
}
