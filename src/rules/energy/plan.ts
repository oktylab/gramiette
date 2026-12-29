import type { EnergyConfig } from '@/config/settings/energy'
import { DAYS_A_WEEK } from '@/domain/days'
import type { PlanLimit, PlanWarning } from '@/domain/energy'
import { roundTo } from '@/domain/numbers'
import { type Body, bySex, composition } from './body'
import { kcalPerKg } from './burn'
import type { PaceNow } from './goal'

// The least kcal a day that something allows.
interface Limit {
  by: PlanLimit
  kcal: number
}

export interface EnergyPlan {
  /** to eat for this pace */
  kcal: number
  /** the same as a target: in steps of ten, or exactly what the person set */
  target: number
  /** what the pace asked for before any limit */
  asked: number
  limit: PlanLimit | null
  /** the pace that is left after the limits */
  kgPerWeek: number
  /** what it goes past, the first the most telling */
  warnings: PlanWarning[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sexFloor(
  person: Pick<Body, 'sex' | 'calcAs'>,
  cfg: Pick<EnergyConfig, 'floorMale' | 'floorFemale'>,
): number {
  return bySex(person, (sex) => (sex === 'male' ? cfg.floorMale : cfg.floorFemale))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What to eat for a goal: the calories the person set, or those of the pace. Only a pace that was chosen with its warnings in
// sight goes past them; without one the limits hold.
export function planFor(maintenance: number, pace: PaceNow, body: Body, cfg: EnergyConfig): EnergyPlan {
  const { kgPerWeek, kcalPerDay, isOwn } = pace
  if (kcalPerDay !== null) {
    const plan = planOn({ asked: kcalPerDay, limits: [leastFood(cfg)] }, maintenance, body, cfg)
    return { ...plan, target: plan.kcal }
  }
  if (isOwn || kgPerWeek >= 0) return planEnergy(maintenance, kgPerWeek, body, cfg)
  const limits = [leastFood(cfg), ...warningLimits(maintenance, body, cfg)]
  return planOn({ asked: kcalFor(maintenance, kgPerWeek, body, cfg), limits }, maintenance, body, cfg)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The plan for a pace that only the least food holds.
export function planEnergy(maintenance: number, kgPerWeek: number, body: Body, cfg: EnergyConfig): EnergyPlan {
  const asked = kcalFor(maintenance, kgPerWeek, body, cfg)
  return planOn({ asked, limits: [leastFood(cfg)] }, maintenance, body, cfg)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The food for a pace. Burn drops a little with less food, so the cut has to be larger than the gap that is wanted.
function kcalFor(maintenance: number, kgPerWeek: number, body: Body, cfg: EnergyConfig): number {
  const perKg = kcalPerKg(composition(body).fatKg, kgPerWeek > 0, cfg)
  return maintenance + (kgPerWeek * perKg) / DAYS_A_WEEK / (1 - cfg.intakeFollow)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function leastFood({ leastKcal }: EnergyConfig): Limit {
  return { by: 'least', kcal: leastKcal }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The share is a guideline's, the fat one old model and a rough ceiling (Alpert 2005).
function warningLimits(maintenance: number, body: Body, cfg: EnergyConfig): Limit[] {
  return [
    { by: 'floor', kcal: sexFloor(body, cfg) },
    { by: 'share', kcal: maintenance * (1 - cfg.maxDeficit) },
    { by: 'fatSupply', kcal: maintenance - cfg.fatSupply * composition(body).fatKg },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The highest of the limits counts.
function planOn(
  { asked, limits }: { asked: number; limits: Limit[] },
  maintenance: number,
  body: Body,
  cfg: EnergyConfig,
): EnergyPlan {
  let kcal = asked
  let limit: PlanLimit | null = null
  for (const { by, kcal: least } of limits) {
    // a body that burns less than a limit holds its weight: losing is never a surplus
    const held = Math.min(least, maintenance)
    if (kcal < held) [kcal, limit] = [held, by]
  }
  const kgPerWeek = paceOn(kcal, maintenance, body, cfg)
  return {
    kcal: Math.round(kcal),
    target: roundTo(kcal, 10),
    asked: Math.round(asked),
    limit,
    kgPerWeek,
    warnings: planWarnings({ kcal, kgPerWeek, maintenance }, body, cfg),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// kg a week that so many kcal a day come to.
export function paceOn(kcal: number, maintenance: number, body: Body, cfg: EnergyConfig): number {
  const perKg = kcalPerKg(composition(body).fatKg, kcal > maintenance, cfg)
  return ((kcal - maintenance) * (1 - cfg.intakeFollow) * DAYS_A_WEEK) / perKg
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a day of food goes past.
function planWarnings(
  { kcal, kgPerWeek, maintenance }: { kcal: number; kgPerWeek: number; maintenance: number },
  body: Body,
  cfg: EnergyConfig,
): PlanWarning[] {
  // targets go in steps of ten, and one that is right at the edge is not past it
  const day = roundTo(kcal, 10)
  const pct = Math.round((1000 * Math.abs(kgPerWeek)) / body.weightKg) / 10
  if (kgPerWeek >= 0) return pct > cfg.fastGain ? [{ by: 'pace', at: cfg.fastGain }] : []
  const floor = sexFloor(body, cfg)
  const fromFat = cfg.fatSupply * composition(body).fatKg
  const warnings = [
    day < floor && { by: 'floor' as const, at: floor },
    pct > cfg.fastLoss && { by: 'pace' as const, at: cfg.fastLoss },
    day < roundTo(maintenance * (1 - cfg.maxDeficit), 10) && { by: 'share' as const, at: cfg.maxDeficit },
    day < roundTo(maintenance - fromFat, 10) && { by: 'fatSupply' as const, at: roundTo(fromFat, 10) },
  ]
  return warnings.filter((warning) => warning !== false)
}
