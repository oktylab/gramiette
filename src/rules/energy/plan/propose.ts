import { energyConfig, type EnergyConfig } from '@/config/settings/energy'
import type { Reason } from '@/domain/energy'
import { hundredths, round10 } from '@/domain/numbers'
import { type Body, type BodyFat, composition } from '@/rules/body/composition'
import { burnDoubt, burnRange, firstGuess } from '@/rules/energy/burn/firstGuess'
import type { Person } from '@/rules/energy/burn/person'
import { macroTargets } from '@/rules/energy/targets/macroTargets'
import { becauseOf } from './advice'
import { forecast, type Forecast } from './forecast'
import { type GoalState, paceNow, type PaceNow } from './goal'
import { type EnergyPlan, planFor, sexFloor } from './plan'

interface Proposal {
  energy: number
  because: Reason
}

export interface Suggestion {
  targets: ReturnType<typeof macroTargets>
  resting: number
  restingFormula: string
  burn: number
  burnRange: [from: number, to: number]
  pal: number
  pace: PaceNow
  plan: EnergyPlan
  bodyFat: BodyFat
  forecast: Forecast
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function proposeFor(
  plan: EnergyPlan,
  now: Proposal & { held: number; plan: EnergyPlan },
  body: Body,
  cfg: EnergyConfig,
): Proposal {
  if (plan.kcal === now.plan.kcal && plan.limit === now.plan.limit) return { energy: now.energy, because: now.because }
  const full = plan.target
  const isStep = now.because === 'step' && Math.sign(plan.kgPerWeek) === Math.sign(now.plan.kgPerWeek)
  const energy = isStep ? Math.max(round10(plan.kcal + now.held), Math.min(full, sexFloor(body, cfg))) : full
  return { energy, because: becauseOf(energy, plan, isStep) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function suggest(
  person: Person,
  goal: GoalState,
  changed?: Partial<EnergyConfig>,
  learnt?: { kcal: number; sd: number },
): Suggestion {
  const cfg = energyConfig(changed)
  const guess = firstGuess(person, cfg)
  const burn = learnt ?? guess
  const pace = paceNow(goal, person, cfg)
  const plan = planFor(burn.kcal, pace, person, cfg)
  const targets = { ...macroTargets(plan.kcal, person, goal.kind, cfg), energy: plan.target }
  return {
    targets,
    resting: guess.resting.kcal,
    restingFormula: guess.resting.formula,
    burn: burn.kcal,
    burnRange: burnRange(burn.kcal, burnDoubt({ sd: burn.sd, guess: guess.kcal }, cfg)),
    pal: hundredths(guess.pal),
    pace,
    plan,
    bodyFat: composition(person).fat,
    forecast: forecast({ body: person, goal, maintenance: burn.kcal, burnSd: burn.sd, eats: targets.energy, cfg }),
  }
}
