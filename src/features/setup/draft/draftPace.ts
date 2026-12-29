import type { PaceWay } from '@/components/goal/paceWay'
import { energyConfig } from '@/config/settings/energy'
import { addDays } from '@/domain/days'
import type { PaceChoice } from '@/domain/goals'
import { choiceOf, goalOn, ownOf, wayToChange } from '@/rules/energy/ownPace'
import { type OwnPaceProblem, ownPaceProblem } from '@/rules/energy/ownPaceProblem'
import type { Suggestion } from '@/rules/energy/suggest'
import { type Draft, goalOf, type Known, personOf } from './draft'
import { burnOf, type Learnt } from './learnt'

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
// Custom starts with the numbers that were shown, or with what was typed before.
export function withPace(draft: Draft, pace: PaceChoice, shownKgPerWeek: number): Partial<Draft> {
  const goal = goalOf(draft)
  const own = draft.typed ?? (goal && wayToChange(goal, shownKgPerWeek, draft.unitSystem))
  if (pace === 'custom') return { pace, own }
  return { pace, own: null, typed: goal && choiceOf(goal) === 'custom' ? own : draft.typed }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Only what the person set can be wrong: a preset is held at the least food, and says so.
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
