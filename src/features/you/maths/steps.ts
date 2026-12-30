import type { WikiSlug } from '@/components/wiki/slugs.gen'
import { TISSUE } from '@/config/energy/tissue'
import type { EnergySettings } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import type { RestingFormula } from '@/domain/energy'
import type { MacroTargets, TargetReasons } from '@/domain/targets'
import { targetName, unitOf } from '@/features/you/targets/targetField'
import { targetWhy } from '@/features/you/targets/targetWhy'
import type { T } from '@/i18n'
import { signed } from '@/page/format/amountText'
import type { Fmt } from '@/page/format/makeFormat'
import { eatNow } from './eatNow'

export const BURN_STEPS = ['resting', 'activity', 'training', 'learned'] as const

export const EAT_STEPS = ['follow', 'pace'] as const

export const FOOD_STEPS = ['protein', 'fat', 'carbohydrate', 'fibre', 'water'] as const

export const STEPS: Record<StepId, Step> = {
  resting: { wiki: 'resting-energy', papers: ['oneill2023', 'macena2022'], isOurs: false, settings: ['resting'] },
  activity: { wiki: 'daily-burn', papers: ['westerterp2013', 'drienergy2023'], isOurs: true, settings: [] },
  training: { wiki: 'daily-burn', papers: ['drenowatz2015', 'careau2021'], isOurs: true, settings: [] },
  learned: { wiki: 'how-burn-is-estimated', papers: ['sanghvi2015', 'hallchow2011'], isOurs: true, settings: [] },
  follow: { wiki: 'adaptation-and-plateaus', papers: ['hall2011', 'polidori2016'], isOurs: false, settings: [] },
  pace: { wiki: 'energy-balance', papers: ['hall2008', 'hall2011'], isOurs: false, settings: [] },
  held: { wiki: 'how-burn-is-estimated', papers: [], isOurs: true, settings: [] },
  protein: {
    wiki: 'protein',
    papers: ['helms2014', 'morton2018', 'refalo2025'],
    isOurs: true,
    settings: ['proteinBasis', 'proteinPerKg'],
  },
  fat: { wiki: 'dietary-fat', papers: ['iraki2019', 'efsa2010fats'], isOurs: true, settings: ['fatPerKg'] },
  carbohydrate: { wiki: 'carbohydrates', papers: [], isOurs: false, settings: [] },
  fibre: { wiki: 'fibre-and-sugar', papers: ['efsa2010fibre', 'who2023carbs'], isOurs: false, settings: [] },
  water: { wiki: 'water', papers: ['efsa2010water'], isOurs: true, settings: [] },
}

export const EQUATION_PAPER: Record<RestingFormula, string> = {
  mifflin: 'mifflin1990',
  tenhaaf: 'tenhaaf2014',
  harris: 'macena2022',
  cunningham: 'tenhaaf2014',
  katch: 'cunningham1991',
}

type FoodStep = (typeof FOOD_STEPS)[number]

export type StepId = (typeof BURN_STEPS | typeof EAT_STEPS | typeof FOOD_STEPS)[number] | 'held'

interface Step {
  wiki: WikiSlug
  papers: string[]
  isOurs: boolean
  settings: (keyof EnergySettings)[]
}

export const isFood = (id: StepId): id is FoodStep => FOOD_STEPS.some((step) => step === id)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stepTitle(id: StepId, t: T): string {
  return isFood(id) ? targetName(id, t) : t(`you.how.${id}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stepValue(id: StepId, state: ReadyEnergy, targets: MacroTargets, fmt: Fmt): string {
  const { burn, advice } = state
  if (isFood(id)) {
    const { shown, unit } = unitOf(id, fmt)
    return `${fmt.num(shown(targets[id] ?? 0), 0)} ${unit}`
  }
  if (id === 'resting') return fmt.energy(burn.resting.kcal)
  const kcal = {
    activity: burn.guess - burn.training - burn.resting.kcal,
    training: burn.training,
    learned: burn.kcal - burn.guess,
    follow: burn.maintenance - burn.kcal,
    pace: advice.plan.kcal - burn.maintenance,
    held: eatNow(state).held?.kcal ?? 0,
  }[id]
  return signed(Math.round(kcal), fmt.energy)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stepInfo(
  id: StepId,
  state: ReadyEnergy,
  reasons: TargetReasons,
  words: { t: T; fmt: Fmt },
): string | null {
  const { t, fmt } = words
  if (isFood(id)) return targetWhy(id, 0, { reasons, burn: state.burn }, words)
  if (id === 'held') return t(`you.how.held.${eatNow(state).held?.by ?? 'keep'}.info`)
  const info = t(`you.how.${id}.info`, { kcal: fmt.energy(TISSUE.fatKcal) })
  return id === 'resting' ? [info, firstWeight(state, words)].filter(Boolean).join(' ') : info
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstWeight({ burn, body }: ReadyEnergy, { t, fmt }: { t: T; fmt: Fmt }): string | null {
  const kg = burn.resting.terms.find(({ of }) => of === 'weightKg')?.value
  if (kg === undefined || fmt.weight(kg) === fmt.weight(body.trendKg)) return null
  return t('you.how.resting.first.info', { v: fmt.weight(kg) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function papersOf(id: StepId, formula: RestingFormula | 'measured'): string[] {
  if (id !== 'resting') return STEPS[id].papers
  return formula === 'measured' ? [] : [...new Set([EQUATION_PAPER[formula], ...STEPS.resting.papers])]
}
