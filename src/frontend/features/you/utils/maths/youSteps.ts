import type { YouWords } from '@/frontend/features/you/schemas/youSettings'
import { YOU_STEP_ABOUT, YOU_STEP_EQUATIONS, YOU_STEPS, type YouStep } from '@/frontend/features/you/config/youSteps'
import { type MacroTargets, type TargetReasons } from '@/shared/schemas/energy/targets'
import { TISSUE } from '@/shared/config/energy/tissue'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { RestingFormula } from '@/shared/enums/energy'
import { targetName, unitOf } from '@/frontend/features/you/utils/plan/youTargetField'
import { targetWhy } from '@/frontend/features/you/utils/plan/youTargetWhy'
import type { T } from '@/shared/i18n/language/translator'
import { signed } from '@/frontend/utils/format/formatAmountText'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import { youEatNow } from './youEatNow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type YouFoodStep = (typeof YOU_STEPS.food)[number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouStepShown {
  id: YouStep
  value: string
  yours: string | null
  formula: string | null
  info: string | null
  papers: readonly string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isFood(id: YouStep): id is YouFoodStep {
  return YOU_STEPS.food.some((step) => step === id)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stepTitle(id: YouStep, t: T): string {
  return isFood(id) ? targetName(id, t) : t(`you.how.${id}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stepValue(id: YouStep, state: ReadyEnergy, targets: MacroTargets, fmt: FormatFmt): string {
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
    held: youEatNow(state).held?.kcal ?? 0,
  }[id]
  return signed(Math.round(kcal), fmt.energy)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stepInfo(id: YouStep, state: ReadyEnergy, reasons: TargetReasons, words: YouWords): string | null {
  const { t, fmt } = words
  if (isFood(id)) return targetWhy(id, 0, { reasons, burn: state.burn }, words)
  if (id === 'held') return t(`you.how.held.${youEatNow(state).held?.by ?? 'keep'}.info`)
  const info = t(`you.how.${id}.info`, { kcal: fmt.energy(TISSUE.fatKcal) })
  return id === 'resting' ? [info, firstWeight(state, words)].filter(Boolean).join(' ') : info
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function papersOf(id: YouStep, formula: RestingFormula | 'measured'): readonly string[] {
  if (id !== 'resting') return YOU_STEP_ABOUT[id].papers
  return formula === 'measured' ? [] : [...new Set([YOU_STEP_EQUATIONS[formula], ...YOU_STEP_ABOUT.resting.papers])]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstWeight({ burn, body }: ReadyEnergy, { t, fmt }: YouWords): string | null {
  const kg = burn.resting.terms.find(({ of }) => of === 'weightKg')?.value
  if (kg === undefined || fmt.weight(kg) === fmt.weight(body.trendKg)) return null
  return t('you.how.resting.first.info', { v: fmt.weight(kg) })
}
