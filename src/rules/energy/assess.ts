import type { OwnTargets } from '@/domain/targets'
import type { EnergyConfig } from '@/config/settings/energy'
import { daysBetween } from '@/domain/days'
import { hundredths } from '@/domain/numbers'
import type { MacroTargets } from '@/domain/targets'
import { type Advice, advise } from './advice'
import { type Composition, composition } from './body'
import { type FirstGuess, firstGuess, type Person } from './burn'
import type { EnergyData } from './energyData'
import { goalOn, type SavedGoal } from './ownPace'
import { type Forecast, forecast, type Steady, steadily } from './forecast'
import { type GoalState, type PaceNow, paceNow } from './goal'
import { type ModelResult, runModel } from './model'
import { splitEnergy } from './split'

const HOLD: GoalState = { kind: 'maintain', pctPerWeek: 0 }

// Another first guess, as a multiple of the one taken.
const OTHER_GUESS = 1.1

// Without a goal no phase has just begun, so nothing has to settle.
const NO_PHASE_DAYS = 999

export interface Known {
  person: Person
  data: EnergyData
  goal: (SavedGoal & { startedOn: string }) | null
  /** the targets of today */
  current: MacroTargets | null
  /** the macros the person typed */
  own: OwnTargets
  /** the last day of the maintenance week that runs */
  pausedUntil: string | null
  today: string
  cfg: EnergyConfig
}

export interface Assessment {
  guess: FirstGuess
  model: ModelResult
  /** how much of a change of the first guess still reaches the maintenance, 1 without a diary */
  guessShare: number
  composition: Composition
  /** the weight people know: the scale without its swings */
  trendKg: number
  pace: PaceNow
  advice: Advice
  proposed: MacroTargets
  /** the targets of the plan in full */
  planned: MacroTargets
  forecast: Forecast
  /** what is eaten lately, kept up; null until the diary has taught the burn */
  asNow: Steady | null
  phaseDays: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From what is known about a person to what they burn, what that means for their goal, and the targets that would follow.
export function assess({ person, data, goal, current, own, pausedUntil, today, cfg }: Known): Assessment {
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
      // a proposal counts once it is taken
      eats: current?.energy ?? advice.energy,
      nextCheckIn: pausedUntil ? daysBetween(today, pausedUntil) + 1 : undefined,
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
// The first guess belongs to the weight the model starts from.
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
  // the model itself says it, run once more from another guess, whose doubt grows with it
  const other = { kcal: OTHER_GUESS * guess.kcal, sd: OTHER_GUESS * guess.sd }
  const moved = runModel({ days, guess: other, fatShare, cfg }).maintenance - model.maintenance
  return { guess, model, guessShare: hundredths(moved / (other.kcal - guess.kcal)) }
}
