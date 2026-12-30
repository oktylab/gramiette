import type { EnergyConfig } from '@/config/settings/energy'
import type { AdviceNote, Reason, Verdict } from '@/domain/energy'
import { logLooksShort } from './believable'
import type { Body } from './body'
import { deficitBlock, type PaceNow } from './goal'
import { type EnergyPlan, planFor, sexFloor } from './plan'
import { type Eaten, eatsTooLittle } from './lowEnergy'
import type { ModelResult } from './model'
import { hundredths, square } from '@/domain/numbers'
import { becauseOf, round10 } from './propose'

export interface Situation {
  model: ModelResult
  pace: PaceNow
  body: Body & { trainingDays: number }
  /** the kcal target of now, if there is one */
  current?: number
  /** days since the goal began */
  phaseDays: number
  /** over the last two weeks */
  eaten?: Eaten | null
  cfg: EnergyConfig
}

export interface Advice {
  verdict: Verdict
  /** kcal to eat from now on, the target of now when nothing should change */
  energy: number
  because: Reason
  /** `energy` less the plan: what is kept back for now */
  held: number
  plan: EnergyPlan
  /** 0 to 1: how far the proposal goes from the target of now to the plan */
  trust: number
  /** worth a word even when the food stays */
  notes: AdviceNote[]
}

const MOVES: Verdict[] = ['tooFast', 'eatLess', 'eatMore']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The check-in: what the numbers of the model mean for the food, in one verdict.
export function advise(now: Situation): Advice {
  const { model, pace, body, current, cfg } = now
  const plan = planFor(model.maintenance, pace, body, cfg)
  const verdict = verdictOf(now, plan)
  const difference = differenceTo(plan, current)
  const moves = MOVES.includes(verdict) || (verdict === 'reached' && Math.abs(difference) >= cfg.smallestStep)
  // the doubt against how far off a target has to be to matter
  const trust = hundredths(square(cfg.boldness) / (square(cfg.boldness) + square(model.burnSd)))
  const energy = moves ? stepTowards(plan, trust, now) : (current ?? plan.target)
  return {
    verdict,
    energy,
    because: becauseOf(energy, plan, moves),
    held: energy - plan.kcal,
    plan,
    trust,
    notes: notesOn(now, plan),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function verdictOf(now: Situation, plan: EnergyPlan): Verdict {
  const { model, pace, current, cfg } = now
  const difference = differenceTo(plan, current)
  if (model.basis.loggedDays < cfg.needDays || model.basis.weighIns < cfg.needWeighIns) return 'learning'
  if (pace.reached) return 'reached'
  // going too fast costs muscle now, so this never waits
  if (losesTooFast(now, plan) && difference > cfg.smallestStep) return 'tooFast'
  if (hidesInWater(now, plan)) return 'water'
  // small, or smaller than the doubt can carry
  if (Math.abs(difference) < Math.max(cfg.smallestStep, 0.5 * model.burnSd)) return 'onTrack'
  if (goesAsPlanned(now, plan) && Math.abs(difference) < 2 * cfg.smallestStep) return 'onTrack'
  if (isSettling(now, difference)) return 'settling'
  return difference < 0 ? 'eatLess' : 'eatMore'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The scale moves as the plan wants it to, so a small change of the food would only follow the noise.
function goesAsPlanned({ model, cfg }: Situation, plan: EnergyPlan): boolean {
  return model.trendKgPerWeek !== null && Math.abs(model.trendKgPerWeek - plan.kgPerWeek) <= cfg.asPlanned
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// kcal that the plan has over the target of now.
function differenceTo(plan: EnergyPlan, current: number | undefined): number {
  return plan.kcal - (current ?? plan.kcal)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// More than 1 % of the weight a week costs muscle (ISSN 2026, Garthe 2011). Food and scale must both say so: with a log that
// misses food, the sum of food and burn alone sees a loss that is not there. A pace the person set is their own choice.
function losesTooFast({ model, pace, body }: Situation, plan: EnergyPlan): boolean {
  if (pace.kgPerWeek >= 0 || pace.isOwn) return false
  const fast = Math.min(1.6 * plan.kgPerWeek, -0.01 * body.weightKg)
  return (model.kgPerWeek ?? 0) < fast && (model.trendKgPerWeek ?? 0) < fast
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The scale stands still while the food says that tissue goes.
function hidesInWater({ model }: Situation, plan: EnergyPlan): boolean {
  if (plan.kgPerWeek >= 0 || model.scaleKgPerWeek === null || !model.hiddenSure) return false
  return model.scaleKgPerWeek > 0.5 * plan.kgPerWeek && (model.kgPerWeek ?? 0) < 0.6 * plan.kgPerWeek
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// In the first weeks water hides what tissue does, both ways. While losing, more food waits too: real danger was found
// before, as too fast, and eating under the floor never waits.
function isSettling({ model, pace, body, current, phaseDays, cfg }: Situation, difference: number): boolean {
  if (phaseDays >= cfg.settleDays || pace.block) return false
  if (difference > 0 && pace.kgPerWeek < 0) return (current ?? 0) >= floorOf({ pace, body, cfg })
  return Math.abs(difference) < 2 * model.burnSd
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Part of the way, by how sure the burn is. From under the floor the way back is one step, not several.
function stepTowards(plan: EnergyPlan, trust: number, now: Situation): number {
  const { current } = now
  const full = plan.target
  if (!current) return full
  const step = round10(current + trust * (plan.kcal - current))
  return plan.kcal > current ? Math.max(step, Math.min(full, floorOf(now))) : step
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The calories under which nobody waits to eat more.
function floorOf({ pace, body, cfg }: Pick<Situation, 'pace' | 'body' | 'cfg'>): number {
  return pace.isOwn ? cfg.leastKcal : sexFloor(body, cfg)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function notesOn(now: Situation, plan: EnergyPlan): AdviceNote[] {
  const { model, pace, body, eaten = null, cfg } = now
  const { basis, burn, burnSd, points } = model
  const daysKnown = points.filter(({ tissueKg }) => tissueKg !== null).length
  const notes = [
    pace.block ?? (eatsUnderBurn(now) && deficitBlock(body)),
    plan.limit,
    basis.loggedDays < cfg.needDays && 'fewDays',
    basis.weighIns < cfg.needWeighIns && 'fewWeighIns',
    eatsTooLittle(body, eaten, cfg) && 'lowEnergy',
    losesMuscleGain(now, plan) && 'bigDeficit',
    logLooksShort(body, burn, burnSd, daysKnown) && 'logShort',
  ] as const
  return notes.filter((note) => typeof note === 'string')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function eatsUnderBurn({ model, current }: Situation): boolean {
  return current ? current < model.burn - 200 : false
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// About 500 kcal a day were enough to cancel the muscle gained from lifting (Murphy 2022).
function losesMuscleGain({ model, pace, body, current, cfg }: Situation, plan: EnergyPlan): boolean {
  if (pace.kgPerWeek >= 0 || !cfg.deficitNote || body.trainingDays < cfg.trainsFrom) return false
  return model.maintenance - (current ?? plan.kcal) > cfg.deficitNote
}
