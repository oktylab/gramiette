import type { MacroTargets, OwnTargets } from '@/shared/schemas/energy/targets'
import type { EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { paceNow, type PaceNow } from '@/shared/calculations/energy/pace'
import { daysBetween } from '@/shared/utils/days'
import { hundredths } from '@/shared/utils/numbers'
import { composition, type BodyComposition } from '@/shared/calculations/body/composition'
import { firstGuess, type FirstGuess } from '@/shared/calculations/energy/firstGuess'
import type { Person } from '@/shared/calculations/energy/person'
import type { EnergyData } from '@/backend/utils/energy/energyData'
import { type ModelResult, runModel } from '@/backend/utils/energy/model'
import { splitEnergy } from '@/shared/calculations/energy/split'
import type { Advice } from '@/shared/schemas/energy/energy'
import { advise } from './advice'
import { forecast, type WeightForecast, steadily, type Steady } from '@/shared/calculations/energy/forecast'
import { type GoalState, goalOn, type SavedGoal } from '@/shared/calculations/energy/goal'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Known {
  person: Person
  data: EnergyData
  goal: (SavedGoal & { startedOn: string }) | null
  current: MacroTargets | null
  own: OwnTargets
  today: string
  cfg: EnergyConfig
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Assessment {
  guess: FirstGuess
  model: ModelResult
  guessShare: number
  composition: BodyComposition
  trendKg: number
  pace: PaceNow
  advice: Advice
  proposed: MacroTargets
  planned: MacroTargets
  forecast: WeightForecast
  asNow: Steady | null
  phaseDays: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function assess({ person, data, goal, current, own, today, cfg }: Known): Assessment {
  const { guess, model, guessShare } = estimate(person, data, cfg)
  const body = { ...person, weightKg: model.trendKg ?? person.weightKg }
  const plan: GoalState = goal ? goalOn(goal, today) : { kind: 'maintain', pctPerWeek: 0 }
  const pace = paceNow(plan, body, cfg)
  const phaseDays = goal ? daysBetween(goal.startedOn, today) : Infinity
  const advice = advise({ model, pace, body, current: current?.energy, phaseDays, eaten: data.eaten, cfg })
  const { loggedDays, weighIns } = model.basis
  const isLearnt = loggedDays >= cfg.needDays && weighIns >= cfg.needWeighIns
  const { maintenance } = model
  const targetsFor = (energy: number): MacroTargets =>
    current?.energy === energy
      ? current
      : { ...current, ...splitEnergy({ energy, current, own, body, kind: plan.kind, cfg }) }
  return {
    guess,
    model,
    guessShare,
    composition: composition(body),
    trendKg: body.weightKg,
    pace,
    advice,
    proposed: targetsFor(advice.energy),
    planned: targetsFor(advice.plan.target),
    forecast: forecast({
      body,
      goal: plan,
      maintenance,
      burnSd: model.burnSd,
      eats: current?.energy ?? advice.energy,
      cfg,
    }),
    asNow:
      isLearnt && data.eaten
        ? steadily({ body, maintenance, eats: data.eaten.kcal, targetKg: plan.targetKg ?? null, cfg })
        : null,
    phaseDays,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function estimate(
  person: Person,
  { days }: EnergyData,
  cfg: EnergyConfig,
): Pick<Assessment, 'guess' | 'model' | 'guessShare'> {
  const weightKg = days.find((day) => day.weightKg !== undefined)?.weightKg ?? person.weightKg
  const atStart = { ...person, weightKg }
  const guess = firstGuess(atStart, cfg)
  const fatShare = composition(atStart).fat.pct / 100
  const model = runModel({ days, guess, fatShare, cfg })
  const other = { kcal: cfg.otherGuess * guess.kcal, sd: cfg.otherGuess * guess.sd }
  const moved = runModel({ days, guess: other, fatShare, cfg }).maintenance - model.maintenance
  return { guess, model, guessShare: hundredths(moved / (other.kcal - guess.kcal)) }
}
