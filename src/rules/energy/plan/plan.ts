import type { EnergyConfig } from '@/config/settings/energy'
import { DAYS_A_WEEK } from '@/domain/days'
import type { PlanLimit, PlanWarning } from '@/domain/energy'
import { roundTo } from '@/domain/numbers'
import { type Body, bySex, composition, kcalPerKg } from '@/rules/body/composition'
import type { PaceNow } from './goal'

interface Limit {
  by: PlanLimit
  kcal: number
}

export interface EnergyPlan {
  kcal: number
  target: number
  asked: number
  limit: PlanLimit | null
  kgPerWeek: number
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
export function planEnergy(maintenance: number, kgPerWeek: number, body: Body, cfg: EnergyConfig): EnergyPlan {
  const asked = kcalFor(maintenance, kgPerWeek, body, cfg)
  return planOn({ asked, limits: [leastFood(cfg)] }, maintenance, body, cfg)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function warningLimits(maintenance: number, body: Body, cfg: EnergyConfig): Limit[] {
  return [
    { by: 'floor', kcal: sexFloor(body, cfg) },
    { by: 'share', kcal: maintenance * (1 - cfg.maxDeficit) },
    { by: 'fatSupply', kcal: maintenance - cfg.fatSupply * composition(body).fatKg },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function planOn(
  { asked, limits }: { asked: number; limits: Limit[] },
  maintenance: number,
  body: Body,
  cfg: EnergyConfig,
): EnergyPlan {
  let kcal = asked
  let limit: PlanLimit | null = null
  for (const { by, kcal: least } of limits) {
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
export function paceOn(kcal: number, maintenance: number, body: Body, cfg: EnergyConfig): number {
  const perKg = kcalPerKg(composition(body).fatKg, kcal > maintenance, cfg)
  return ((kcal - maintenance) * (1 - cfg.intakeFollow) * DAYS_A_WEEK) / perKg
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function planWarnings(
  { kcal, kgPerWeek, maintenance }: { kcal: number; kgPerWeek: number; maintenance: number },
  body: Body,
  cfg: EnergyConfig,
): PlanWarning[] {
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
