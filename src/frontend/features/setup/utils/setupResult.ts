import type { SetupDraft, SetupKnown, SetupLearnt } from '@/frontend/features/setup/schemas/setupDraft'
import { type EnergyOwnPaceProblem, energyPaceProblem } from '@/frontend/utils/energy/energyPaceProblem'
import { asSaved, goalWith, ownPaceOf, paceAgain } from '@/frontend/utils/energy/energyOwnPace'
import { suggest, type EnergySuggestion } from '@/frontend/utils/energy/energyPropose'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { firstGuess } from '@/shared/calculations/energy/firstGuess'
import { goalOn, type SavedGoal } from '@/shared/calculations/energy/goal'
import { type Person, personOf } from '@/shared/calculations/energy/person'
import type { OwnPace } from '@/shared/schemas/energy/goals'
import { bodyProblem } from './setupProblem'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function setupPerson(draft: SetupDraft, known: SetupKnown, today: string): Person | null {
  if (bodyProblem(draft)) return null
  const { measuredRestingKcal, lifeStage } = known
  const calcAs = draft.sex === 'other' ? draft.calcAs : null
  return personOf({ ...draft, calcAs, measuredRestingKcal, lifeStage }, draft.weightKg, today).person
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function goalOf(draft: SetupDraft, today: string): SavedGoal | null {
  const { goal: kind, pace, own, targetKg, weightKg, stored, unitSystem } = draft
  if (!kind || !weightKg) return null
  const again = (way: OwnPace | null): OwnPace | null => way && paceAgain(way, targetKg && targetKg - weightKg, today)
  const running = stored?.kind === kind ? asSaved(stored) : null
  if (running && pace === null)
    return { ...running, targetKg, ...(targetKg !== running.targetKg && again(ownPaceOf(running))) }
  const isCustom = pace === 'custom'
  const goal = goalWith(isCustom ? 'normal' : (pace ?? 'normal'), { kind, targetKg }, weightKg, unitSystem)
  return isCustom ? { ...goal, pace, ...again(own) } : goal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function resultOf(
  draft: SetupDraft,
  known: SetupKnown,
  today: string,
  learnt?: SetupLearnt | null,
): EnergySuggestion | null {
  const person = setupPerson(draft, known, today)
  const goal = goalOf(draft, today)
  if (!person || !draft.everyday || !goal) return null
  return suggest(person, goalOn(goal, today), known.settings.energyModel, burnOf(person, known, today, learnt))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function resultProblem(
  draft: SetupDraft,
  known: SetupKnown,
  today: string,
  learnt?: SetupLearnt | null,
): EnergyOwnPaceProblem | null {
  const person = setupPerson(draft, known, today)
  const goal = goalOf(draft, today)
  if (!person || !goal) return null
  const { kcal: maintenance, sd: burnSd } = burnOf(person, known, today, learnt)
  return energyPaceProblem(
    goal,
    { body: person, maintenance, burnSd, cfg: energyConfig(known.settings.energyModel) },
    today,
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function burnOf(
  person: Person,
  known: SetupKnown,
  today: string,
  learnt?: SetupLearnt | null,
): { kcal: number; sd: number } {
  const cfg = energyConfig(known.settings.energyModel)
  const guess = firstGuess(person, cfg)
  if (!learnt) return guess
  const { burn, answers } = learnt
  const before = setupPerson({ ...answers, weightKg: person.weightKg }, known, today)
  const moved = before ? guess.kcal - firstGuess(before, cfg).kcal : 0
  return { kcal: Math.round(burn.maintenance + burn.guessShare * moved), sd: burn.sd }
}
