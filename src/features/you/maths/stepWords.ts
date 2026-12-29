import { TISSUE } from '@/config/energy/tissue'
import type { ReadyEnergy } from '@/contracts/energy'
import type { TargetReasons } from '@/domain/targetReasons'
import type { MacroTargets } from '@/domain/targets'
import { targetName, unitOf } from '@/features/you/plan/numbers/targetFields'
import { targetWhy } from '@/features/you/plan/numbers/targetWhy'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { signed } from '@/page/format/signed'
import { eatNow } from './eatNow'
import { FOOD_STEPS, type StepId } from './steps'

type FoodStep = (typeof FOOD_STEPS)[number]

export const isFood = (id: StepId): id is FoodStep => FOOD_STEPS.some((step) => step === id)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stepTitle(id: StepId, t: T): string {
  return isFood(id) ? targetName(id, t) : t(`you.how.${id}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the step gives, or what it adds and takes away.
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
// The equation takes the weight the diary began with, which is not the one the other screens show.
function firstWeight({ burn, body }: ReadyEnergy, { t, fmt }: { t: T; fmt: Fmt }): string | null {
  const kg = burn.resting.terms.find(({ of }) => of === 'weightKg')?.value
  if (kg === undefined || fmt.weight(kg) === fmt.weight(body.trendKg)) return null
  return t('you.how.resting.first.info', { v: fmt.weight(kg) })
}
