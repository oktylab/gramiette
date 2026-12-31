import { ADVICE } from '@/backend/config/energy/advice'
import type { EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { deficitBlock } from '@/shared/calculations/energy/lowWeight'
import type { PaceNow } from '@/shared/calculations/energy/pace'
import type { Advice } from '@/shared/schemas/energy/energy'
import type { AdviceNote, Verdict } from '@/shared/enums/energy'
import { hundredths, round10, square } from '@/shared/utils/numbers'
import type { Body } from '@/shared/calculations/body/composition'
import { logLooksShort } from './believable'
import { type Eaten, eatsTooLittle } from './lowDays'
import type { ModelResult } from './model'
import { type EnergyPlan, planFor, sexFloor, becauseOf } from '@/shared/calculations/energy/plan'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Situation {
  model: ModelResult
  pace: PaceNow
  body: Body & { trainingDays: number }
  current: number | undefined
  phaseDays: number
  eaten?: Eaten | null
  cfg: EnergyConfig
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function advise(now: Situation): Advice {
  const { model, pace, body, current, cfg } = now
  const plan = planFor(model.maintenance, pace, body, cfg)
  const verdict = verdictOf(now, plan)
  const difference = differenceTo(plan, current)
  const isOff = verdict === 'tooFast' || verdict === 'eatLess' || verdict === 'eatMore'
  const moves = isOff || (verdict === 'reached' && Math.abs(difference) >= cfg.smallestStep)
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
  if (losesTooFast(now, plan) && difference > cfg.smallestStep) return 'tooFast'
  if (hidesInWater(now, plan)) return 'water'
  if (Math.abs(difference) < Math.max(cfg.smallestStep, ADVICE.withinDoubt * model.burnSd)) return 'onTrack'
  if (goesAsPlanned(now, plan) && Math.abs(difference) < ADVICE.plannedSteps * cfg.smallestStep) return 'onTrack'
  if (isSettling(now, difference)) return 'settling'
  return difference < 0 ? 'eatLess' : 'eatMore'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function goesAsPlanned({ model, cfg }: Situation, plan: EnergyPlan): boolean {
  return model.trendKgPerWeek !== null && Math.abs(model.trendKgPerWeek - plan.kgPerWeek) <= cfg.asPlanned
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function differenceTo(plan: EnergyPlan, current: number | undefined): number {
  return plan.kcal - (current ?? plan.kcal)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function losesTooFast({ model, pace, body }: Situation, plan: EnergyPlan): boolean {
  if (pace.kgPerWeek >= 0 || pace.isOwn) return false
  const fast = Math.min(ADVICE.fastTimes * plan.kgPerWeek, -ADVICE.fastShare * body.weightKg)
  return (model.kgPerWeek ?? 0) < fast && (model.trendKgPerWeek ?? 0) < fast
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function hidesInWater({ model }: Situation, plan: EnergyPlan): boolean {
  if (plan.kgPerWeek >= 0 || model.scaleKgPerWeek === null || !model.hiddenSure) return false
  const isScaleStill = model.scaleKgPerWeek > ADVICE.scaleStill * plan.kgPerWeek
  return isScaleStill && (model.kgPerWeek ?? 0) < ADVICE.tissueGoes * plan.kgPerWeek
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isSettling({ model, pace, body, current, phaseDays, cfg }: Situation, difference: number): boolean {
  if (phaseDays >= cfg.settleDays || pace.block) return false
  if (difference > 0 && pace.kgPerWeek < 0) return (current ?? 0) >= floorOf({ pace, body, cfg })
  return Math.abs(difference) < ADVICE.settlingDoubt * model.burnSd
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stepTowards(plan: EnergyPlan, trust: number, now: Situation): number {
  const { current } = now
  const full = plan.target
  if (!current) return full
  const step = round10(current + trust * (plan.kcal - current))
  return plan.kcal > current ? Math.max(step, Math.min(full, floorOf(now))) : step
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  return current ? current < model.burn - ADVICE.underBurnKcal : false
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function losesMuscleGain({ model, pace, body, current, cfg }: Situation, plan: EnergyPlan): boolean {
  if (pace.kgPerWeek >= 0 || !cfg.deficitNote || body.trainingDays < cfg.trainsFrom) return false
  return model.maintenance - (current ?? plan.kcal) > cfg.deficitNote
}
