import { energyConfig, type EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { paceNow, type PaceNow } from '@/shared/calculations/energy/pace'
import type { Reason } from '@/shared/enums/energy'
import { hundredths, round10 } from '@/shared/utils/numbers'
import { type Body, type BodyFat, composition } from '@/shared/calculations/body/composition'
import { burnDoubt, burnRange, firstGuess } from '@/shared/calculations/energy/firstGuess'
import type { Person } from '@/shared/calculations/energy/person'
import { macroTargets } from '@/shared/calculations/energy/macroTargets'
import { becauseOf, type EnergyPlan, planFor, sexFloor } from '@/shared/calculations/energy/plan'
import { forecast, type WeightForecast } from '@/shared/calculations/energy/forecast'
import { type GoalState } from '@/shared/calculations/energy/goal'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Proposal {
  energy: number
  because: Reason
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface EnergySuggestion {
  targets: ReturnType<typeof macroTargets>
  resting: number
  restingFormula: string
  burn: number
  burnRange: [from: number, to: number]
  pal: number
  pace: PaceNow
  plan: EnergyPlan
  bodyFat: BodyFat
  forecast: WeightForecast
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
): EnergySuggestion {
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
