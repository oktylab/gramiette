import { withOwn } from './split'
import type { UserSettings } from '@/config/settings/app'
import { energyConfig } from '@/config/settings/energy'
import type { Verdict } from '@/domain/energy'
import type { GoalKind } from '@/domain/goals'
import { MACRO_CODES } from '@/domain/macros'
import type { MacroTargets } from '@/domain/targets'
import { type BodyFacts, type BodyNow, targetBody } from './targetBody'
import { macroTargets } from './targets'

// A person with what the engine makes of them.
export interface Standing {
  user: BodyFacts & { settings: Pick<UserSettings, 'energyModel' | 'ownTargets'> }
  state: BodyNow & {
    goal: { kind: GoalKind } | null
    advice: { verdict: Verdict }
    /** the targets of the plan in full */
    planned: MacroTargets
  }
}

const OTHERS = ['fibre', 'saturatedFat', 'water'] as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The targets once a fact they rest on is corrected: the new plan in full, because a correction is no check-in. Null when
// they stay.
export function correctedTargets(current: MacroTargets, before: Standing, after: Standing): MacroTargets | null {
  if (current.energy === undefined) return null
  const energy = isMoved(before, after) ? after.state.planned.energy : current.energy
  if (energy === undefined) return null
  const was = ruledFor(before, current.energy)
  const now = ruledFor(after, current.energy)
  const next = ruledFor(after, energy)
  const hasNewRules = MACRO_CODES.some((key) => was[key] !== now[key])
  const kept = energy === current.energy ? current : after.state.planned
  const { protein = 0, carbohydrate = 0, fat = 0 } = next
  const macros = hasNewRules ? withOwn(energy, { protein, carbohydrate, fat }, after.user.settings.ownTargets) : kept
  // the ones that the person set to another number stay
  const others = OTHERS.filter((key) => current[key] !== undefined && current[key] === was[key])
  const targets = { ...current, energy, ...only(macros, MACRO_CODES), ...only(next, others) }
  return [...MACRO_CODES, ...OTHERS, 'energy' as const].some((key) => targets[key] !== current[key]) ? targets : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Once the diary has shown the burn, a fact moves the plan by little or nothing, and less than a step is no news.
function isMoved(before: Standing, after: Standing): boolean {
  const { smallestStep } = energyConfig(after.user.settings.energyModel)
  const moved = Math.abs((after.state.planned.energy ?? 0) - (before.state.planned.energy ?? 0))
  return after.state.advice.verdict === 'learning' ? moved > 0 : moved >= smallestStep
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ruledFor({ user, state }: Standing, kcal: number): MacroTargets {
  const body = targetBody(user, state)
  return body ? macroTargets(kcal, body, state.goal?.kind ?? 'maintain', energyConfig(user.settings.energyModel)) : {}
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function only(targets: MacroTargets, keys: readonly (keyof MacroTargets)[]): MacroTargets {
  return Object.fromEntries(keys.map((key) => [key, targets[key]]))
}
