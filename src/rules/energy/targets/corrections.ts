import type { UserSettings } from '@/config/settings/app'
import { energyConfig } from '@/config/settings/energy'
import type { BodyFatSource, DECISIONS, Verdict } from '@/domain/energy'
import type { GoalKind } from '@/domain/goals'
import { MACRO_CODES } from '@/domain/nutrients'
import type { MacroTargets, TargetSource } from '@/domain/targets'
import type { PersonFacts } from '@/rules/energy/burn/person'
import type { Recorded } from '@/rules/energy/burn/recordedBurn'
import { macroTargets, type TargetBody } from './macroTargets'
import { withOwn } from './split'

const OTHERS = ['fibre', 'saturatedFat', 'water'] as const

const FOOD = ['energy', 'protein', 'carbohydrate', 'fat'] as const

interface Standing {
  user: BodyFacts & { settings: Pick<UserSettings, 'energyModel' | 'ownTargets'> }
  state: BodyNow & {
    goal: { kind: GoalKind } | null
    advice: { verdict: Verdict }
    planned: MacroTargets
  }
}

interface StoredTarget {
  effectiveFrom: string
  targets: MacroTargets
  source: TargetSource
}

interface Answered {
  date: string
  status: (typeof DECISIONS)[number]
  proposed: MacroTargets
}

type BodyFacts = Pick<PersonFacts, 'sex' | 'calcAs' | 'birthYear' | 'heightCm' | 'lifeStage' | 'trainingDays'>

interface BodyNow {
  today: string
  body: { trendKg: number; fat: { source: BodyFatSource; pct: number } }
  burn: { recorded: Pick<Recorded, 'isEnough' | 'trainingDays'> | null }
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
  const others = OTHERS.filter((key) => current[key] !== undefined && current[key] === was[key])
  const targets = { ...current, energy, ...only(macros, MACRO_CODES), ...only(next, others) }
  return [...MACRO_CODES, ...OTHERS, 'energy' as const].some((key) => targets[key] !== current[key]) ? targets : null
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isOwnTarget(target: StoredTarget, checkIns: Answered[], planned: MacroTargets): boolean {
  const { targets, source, effectiveFrom } = target
  const isEdited = checkIns.some(({ date, status }) => date === effectiveFrom && status === 'edited')
  if (source !== 'manual' && !(source === 'checkin' && isEdited)) return false
  return ![planned, ...checkIns.map(({ proposed }) => proposed)].some((known) => isSameFood(targets, known))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isSameFood(one: MacroTargets, other: MacroTargets): boolean {
  return FOOD.every((key) => one[key] === other[key])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function targetBody(facts: BodyFacts, { body, burn, today }: BodyNow): TargetBody | null {
  const { sex, calcAs, birthYear, heightCm, lifeStage, trainingDays } = facts
  if (!sex || !birthYear || !heightCm) return null
  return {
    sex,
    calcAs,
    age: Number(today.slice(0, 4)) - birthYear,
    heightCm,
    weightKg: body.trendKg,
    lifeStage,
    trainingDays: burn.recorded?.isEnough ? burn.recorded.trainingDays : (trainingDays ?? 0),
    measured: body.fat.source === 'bmi' ? undefined : { bodyFatPct: body.fat.pct },
  }
}
