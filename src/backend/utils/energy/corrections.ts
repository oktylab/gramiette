import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { UserSettings } from '@/shared/config/settings/app'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { DECISIONS, Verdict, TargetSource } from '@/shared/enums/energy'
import type { GoalKind } from '@/shared/enums/goals'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import { macroTargets } from '@/shared/calculations/energy/macroTargets'
import { withOwn } from '@/shared/calculations/energy/split'
import { type BodyFacts, type BodyNow, targetBody } from '@/shared/calculations/energy/targetBody'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Standing {
  user: BodyFacts & { settings: Pick<UserSettings, 'energyModel' | 'ownTargets'> }
  state: BodyNow & {
    goal: { kind: GoalKind } | null
    advice: { verdict: Verdict }
    planned: MacroTargets
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface StoredTarget {
  effectiveFrom: string
  targets: MacroTargets
  source: TargetSource
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Answered {
  date: string
  status: (typeof DECISIONS)[number]
  proposed: MacroTargets
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  const others = ['fibre', 'saturatedFat', 'water'] as const
  const ruled = others.filter((key) => current[key] !== undefined && current[key] === was[key])
  const targets = { ...current, energy, ...only(macros, MACRO_CODES), ...only(next, ruled) }
  return [...MACRO_CODES, ...others, 'energy' as const].some((key) => targets[key] !== current[key]) ? targets : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isOwnTarget(target: StoredTarget, checkIns: Answered[], planned: MacroTargets): boolean {
  const { targets, source } = target
  if (source !== 'manual') return false
  return ![planned, ...checkIns.map(({ proposed }) => proposed)].some((known) => isSameFood(targets, known))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isSameFood(one: MacroTargets, other: MacroTargets): boolean {
  return [...MACRO_CODES, 'energy' as const].every((key) => one[key] === other[key])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
