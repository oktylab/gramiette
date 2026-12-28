import type { EnergyConfig } from '@/config/settings/energy'
import type { Reason } from '@/domain/energy'
import type { Body } from './body'
import { type EnergyPlan, sexFloor } from './plan'
import { roundTo } from '@/domain/numbers'

export interface Proposal {
  energy: number
  because: Reason
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function round10(kcal: number): number {
  return roundTo(kcal, 10)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The one reason every screen gives. The plan says what the goal asks for; a check-in may go only part of the way, or wait,
// while the burn is not sure yet.
export function becauseOf(energy: number, plan: EnergyPlan, moves: boolean): Reason {
  if (Math.abs(energy - plan.kcal) <= 10) return plan.limit ? 'limit' : 'plan'
  return moves ? 'step' : 'keep'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The proposal for any goal, from the answer for the one the person has now, and for that one exactly the same. Another goal
// gets its plan in full: the target of now belongs to the old goal, and carried over it could make "gain" a deficit. A
// step stays a step, by the same `held` kcal, only while the direction is the same.
export function proposeFor(
  plan: EnergyPlan,
  now: Proposal & { held: number; plan: EnergyPlan },
  body: Body,
  cfg: EnergyConfig,
): Proposal {
  if (plan.kcal === now.plan.kcal && plan.limit === now.plan.limit) return { energy: now.energy, because: now.because }
  const full = plan.target
  const isStep = now.because === 'step' && Math.sign(plan.kgPerWeek) === Math.sign(now.plan.kgPerWeek)
  // holding back never takes a target under the floor that the plan itself respects
  const energy = isStep ? Math.max(round10(plan.kcal + now.held), Math.min(full, sexFloor(body, cfg))) : full
  return { energy, because: becauseOf(energy, plan, isStep) }
}
