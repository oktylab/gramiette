import type { PaceWay } from '@/components/energy/paceWay'
import { energyConfig } from '@/config/settings/energy'
import type { Burn } from '@/contracts/energy'
import { addDays } from '@/domain/days'
import type { DeficitBlock } from '@/domain/energy'
import type { OwnPace, PaceChoice } from '@/domain/goals'
import { localISO } from '@/page/format/days'
import { firstGuess } from '@/rules/energy/burn/firstGuess'
import type { Person } from '@/rules/energy/burn/person'
import { deficitBlock } from '@/rules/energy/plan/goal'
import {
  asSaved,
  choiceOf,
  goalOn,
  goalWith,
  ownOf,
  ownPaceProblem,
  type OwnPaceProblem,
  paceAgain,
  type SavedGoal,
  wayToChange,
} from '@/rules/energy/plan/ownPace'
import { suggest, type Suggestion } from '@/rules/energy/plan/propose'
import { bodyProblem, type Draft, type Known } from './draft'

export interface Learnt {
  burn: Pick<Burn, 'maintenance' | 'sd' | 'guessShare'>
  answers: Draft
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function blockOf(draft: Draft, known: Known): DeficitBlock | null {
  const person = personOf(draft, known)
  return person && deficitBlock(person)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function goalOf(draft: Draft, today = localISO()): SavedGoal | null {
  const { goal: kind, pace, own, targetKg, weightKg, stored, unitSystem } = draft
  if (!kind || !weightKg) return null
  const again = (way: OwnPace | null): OwnPace | null => way && paceAgain(way, targetKg && targetKg - weightKg, today)
  const running = stored?.kind === kind ? asSaved(stored) : null
  if (running && pace === null)
    return { ...running, targetKg, ...(targetKg !== running.targetKg && again(ownOf(running))) }
  const isCustom = pace === 'custom'
  const goal = goalWith(isCustom ? 'normal' : (pace ?? 'normal'), { kind, targetKg }, weightKg, unitSystem)
  return isCustom ? { ...goal, pace, ...again(own) } : goal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function resultOf(draft: Draft, known: Known, learnt?: Learnt | null): Suggestion | null {
  const today = localISO()
  const person = personOf(draft, known)
  const goal = goalOf(draft, today)
  if (!person || !draft.everyday || !goal) return null
  const { energyModel } = known.settings
  return suggest(person, goalOn(goal, today), energyModel, learnt ? burnOf(person, known, learnt) : undefined)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function personOf(draft: Draft, { measuredRestingKcal, lifeStage }: Known): Person | null {
  const { sex, calcAs, birthYear, heightCm, weightKg, everyday, trainingDays, activityFactor } = draft
  if (bodyProblem(draft) || !sex || !birthYear || !heightCm || !weightKg) return null
  return {
    sex,
    calcAs: sex === 'other' ? calcAs : null,
    age: new Date().getFullYear() - birthYear,
    heightCm,
    weightKg,
    everyday: everyday ?? 'sitting',
    trainingDays,
    activityFactor,
    measuredRestingKcal,
    lifeStage,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wayOf({ targets, plan, forecast }: Suggestion, today: string): PaceWay {
  const { daysToGoal, stop } = forecast
  const { kgPerWeek, limit, warnings } = plan
  const date = daysToGoal === null ? null : addDays(today, daysToGoal)
  return { kcal: targets.energy, kgPerWeek, date, stop, limit, warnings }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withPace(draft: Draft, pace: PaceChoice, shownKgPerWeek: number): Partial<Draft> {
  const goal = goalOf(draft)
  const own = draft.typed ?? (goal && wayToChange(goal, shownKgPerWeek, draft.unitSystem))
  if (pace === 'custom') return { pace, own }
  return { pace, own: null, typed: goal && choiceOf(goal) === 'custom' ? own : draft.typed }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function paceProblem(draft: Draft, known: Known, learnt: Learnt | null, today: string): OwnPaceProblem | null {
  const person = personOf(draft, known)
  const goal = goalOf(draft, today)
  if (!person || !goal || choiceOf(goal) !== 'custom') return null
  const { kcal: maintenance, sd: burnSd } = burnOf(person, known, learnt)
  const cfg = energyConfig(known.settings.energyModel)
  const way = { body: person, goal: goalOn(goal, today), maintenance, burnSd, cfg }
  const own = ownOf(goal)
  return own && ownPaceProblem(own, way, today)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function burnOf(person: Person, known: Known, learnt?: Learnt | null): { kcal: number; sd: number } {
  return learnt ? burnNow(person, learnt, known) : firstGuess(person, energyConfig(known.settings.energyModel))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function burnNow(person: Person, { burn, answers }: Learnt, known: Known): { kcal: number; sd: number } {
  const cfg = energyConfig(known.settings.energyModel)
  const before = personOf({ ...answers, weightKg: person.weightKg }, known)
  const moved = before ? firstGuess(person, cfg).kcal - firstGuess(before, cfg).kcal : 0
  return { kcal: Math.round(burn.maintenance + burn.guessShare * moved), sd: burn.sd }
}
