import { energyConfig, type EnergyConfig } from '@/config/settings/energy'
import { type BodyFat, composition } from './body'
import { firstGuess, type Person } from './burn'
import { burnDoubt, burnRange } from './burnDoubt'
import { type Forecast, forecast } from './forecast'
import { type GoalState, type PaceNow, paceNow } from './goal'
import { type EnergyPlan, planFor } from './plan'
import { hundredths } from '@/domain/numbers'
import { macroTargets } from './targets'

export interface Suggestion {
  targets: ReturnType<typeof macroTargets>
  resting: number
  restingFormula: string
  burn: number
  /** where the burn most likely lies, kcal: about two in three times */
  burnRange: [from: number, to: number]
  pal: number
  pace: PaceNow
  plan: EnergyPlan
  bodyFat: BodyFat
  forecast: Forecast
}

// The answer of the setup: from a handful of facts to the targets of a day, with how they came about. `learnt` is the burn
// that the diary has shown, in place of the first guess.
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
