import type { EnergyConfig } from '@/config/settings/energy'
import { daysBetween } from '@/domain/days'
import { hundredths } from '@/domain/numbers'
import type { MacroTargets, OwnTargets } from '@/domain/targets'
import { composition, type Composition } from '@/rules/body/composition'
import { firstGuess, type FirstGuess } from '@/rules/energy/burn/firstGuess'
import type { Person } from '@/rules/energy/burn/person'
import type { EnergyData } from '@/rules/energy/estimate/energyData'
import { type ModelResult, runModel } from '@/rules/energy/estimate/model'
import { splitEnergy } from '@/rules/energy/targets/split'
import { type Advice, advise } from './advice'
import { forecast, type Forecast, steadily, type Steady } from './forecast'
import { type GoalState, paceNow, type PaceNow } from './goal'
import { goalOn, type SavedGoal } from './ownPace'

const HOLD: GoalState = { kind: 'maintain', pctPerWeek: 0 }

const OTHER_GUESS = 1.1

const NO_PHASE_DAYS = 999

interface Known {
  person: Person
  data: EnergyData
  goal: (SavedGoal & { startedOn: string }) | null
  current: MacroTargets | null
  own: OwnTargets
  today: string
  cfg: EnergyConfig
}

export interface Assessment {
  guess: FirstGuess
  model: ModelResult
  guessShare: number
  composition: Composition
  trendKg: number
  pace: PaceNow
  advice: Advice
  proposed: MacroTargets
  planned: MacroTargets
  forecast: Forecast
  asNow: Steady | null
  phaseDays: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function assess({ person, data, goal, current, own, today, cfg }: Known): Assessment {
  const { guess, model, guessShare } = estimate(person, data, cfg)
  const body = { ...person, weightKg: model.trendKg ?? person.weightKg }
  const plan = goal ? goalOn(goal, today) : HOLD
  const pace = paceNow(plan, body, cfg)
  const phaseDays = goal ? daysBetween(goal.startedOn, today) : NO_PHASE_DAYS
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
  const other = { kcal: OTHER_GUESS * guess.kcal, sd: OTHER_GUESS * guess.sd }
  const moved = runModel({ days, guess: other, fatShare, cfg }).maintenance - model.maintenance
  return { guess, model, guessShare: hundredths(moved / (other.kcal - guess.kcal)) }
}
