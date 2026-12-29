import { TISSUE } from '@/config/energy/tissue'
import type { ReadyEnergy } from '@/contracts/energy'
import type { TargetReasons } from '@/domain/targetReasons'
import type { MacroTargets } from '@/domain/targets'
import { targetName, unitOf } from '@/features/you/plan/numbers/targetFields'
import { targetWhy } from '@/features/you/plan/numbers/targetWhy'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { signed } from '@/page/format/signed'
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
export function stepValue(id: StepId, { burn, advice }: ReadyEnergy, targets: MacroTargets, fmt: Fmt): string {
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
  }[id]
  return signed(Math.round(kcal), fmt.energy)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stepInfo(
  id: StepId,
  burn: ReadyEnergy['burn'],
  reasons: TargetReasons,
  words: { t: T; fmt: Fmt },
): string | null {
  if (isFood(id)) return targetWhy(id, 0, { reasons, burn }, words)
  return words.t(`you.how.${id}.info`, { kcal: words.fmt.energy(TISSUE.fatKcal) })
}
