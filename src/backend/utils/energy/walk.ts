import { ESTIMATE } from '@/backend/config/energy/estimate'
import type { EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { clamp, mean, square } from '@/shared/utils/numbers'
import { kcalPerKg } from '@/shared/calculations/body/composition'
import type { FirstGuess } from '@/shared/calculations/energy/firstGuess'
import { at, type Estimate, type Mat, observe, predict, type Step, type Vec } from './kalman'
import type { ModelDay } from './model'
import { expectedWater, nextShift, type Shift } from './shift'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Start {
  kg: number
  fatKg: number
  guess: Pick<FirstGuess, 'kcal' | 'sd'>
  cfg: EnergyConfig
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Evening extends Step {
  shift: Shift
  waterKg: number
  waistKnown: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Night {
  before: Evening
  yesterday: ModelDay
  today: ModelDay
  eaten: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function walkDays(days: ModelDay[], start: Start): Evening[] {
  const usual = usualIntake(days)
  const evenings: Evening[] = []
  for (const [i, today] of days.entries()) {
    const before = evenings.at(-1)
    const yesterday = days[i - 1]
    if (before && yesterday) {
      const eaten = yesterday.intake ?? usual(i - 1)
      evenings.push(nextEvening({ before, yesterday, today, eaten }, start))
    } else if (today.weightKg !== undefined) evenings.push(firstEvening(today, start))
  }
  return evenings
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function usualIntake(days: ModelDay[]): (day: number) => number | null {
  const logged = (from: ModelDay[]): number[] =>
    from.flatMap(({ intake, fast }) => (intake === undefined || fast ? [] : [intake]))
  const all = logged(days)
  const always = all.length ? mean(all) : null
  return (day) => {
    const near = logged(days.slice(Math.max(0, day - ESTIMATE.gapDays), day + ESTIMATE.gapDays + 1))
    return near.length >= ESTIMATE.gapNeeds ? mean(near) : always
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function startOf({ kg, guess, cfg }: Start): Estimate {
  const fast = square(cfg.fastWater)
  const slow = square(cfg.slowWater)
  return {
    mean: [kg, guess.kcal, 0, 0, 0],
    cov: [
      [fast + slow + square(cfg.scaleError), 0, -fast, -slow, 0],
      [0, square(guess.sd), 0, 0, 0],
      [-fast, 0, fast, 0, 0],
      [-slow, 0, 0, slow, 0],
      [0, 0, 0, 0, 0],
    ],
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function burnOn({ mean: [tissue = 0, burn = 0] }: Estimate, shift: Shift, { kg, cfg }: Start): number {
  return burn + cfg.burnPerKg * (tissue - kg) + shift.burn
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstEvening({ waistCm }: ModelDay, start: Start): Evening {
  const expected = startOf(start)
  const measured = withWaist(expected, waistCm, false, start.cfg)
  return { motion: [], expected, shift: { burn: 0, eaten: 0, settled: 0 }, waterKg: 0, ...measured }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nextEvening(night: Night, start: Start): Evening {
  const { before, yesterday, today, eaten } = night
  const { guess, cfg } = start
  const { motion, moved, noise } = overNight(night, start)
  const expected = predict(before.known, motion, moved, noise)
  const shift = eaten === null ? before.shift : nextShift(before.shift, eaten, guess.kcal, cfg)
  const waterKg = expectedWater(shift, expected.mean[1] ?? 0, guess.kcal, cfg)
  const variance = square(cfg.scaleError) + (today.tagged || yesterday.tagged ? square(cfg.taggedError) : 0)
  const weighed =
    today.weightKg === undefined
      ? expected
      : observe(expected, { of: [1, 0, 1, 1, 0], value: today.weightKg - waterKg, variance })
  const measured = withWaist(withBelievableBurn(weighed, cfg), today.waistCm, before.waistKnown, cfg)
  return { motion, expected, shift, waterKg, ...measured }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function overNight({ before, yesterday, today, eaten }: Night, start: Start): { motion: Mat; moved: Vec; noise: Vec } {
  const { kg: startKg, fatKg, guess, cfg } = start
  const burn = burnOn(before.known, before.shift, start)
  const balance = (eaten ?? burn) - burn
  const changed = (before.known.mean[0] ?? 0) - startKg
  const perKg = kcalPerKg(fatKg + cfg.fatOfChange * changed, balance > 0, cfg)
  const tissue = eaten === null ? [1, 0] : [1 - cfg.burnPerKg / perKg, -1 / perKg]
  const gained = eaten === null ? 0 : (eaten - before.shift.burn + cfg.burnPerKg * startKg) / perKg
  return {
    motion: [
      [...tissue, 0, 0, 0],
      [0, 1, 0, 0, 0],
      [0, 0, cfg.fastKeep, 0, 0],
      [0, 0, 0, cfg.slowKeep, 0],
      [0, 0, 0, 0, 1],
    ],
    moved: [gained, 0, 0, 0, 0],
    noise: [
      square((eaten === null ? guess.sd : intakeError(yesterday, cfg)) / perKg),
      square(cfg.burnDrift) + (today.lifeChange ? square(cfg.lifeChange) : 0),
      square(cfg.fastWater) * (1 - square(cfg.fastKeep)),
      square(cfg.slowWater) * (1 - square(cfg.slowKeep)),
      square(ESTIMATE.waistDrift),
    ],
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function intakeError({ intake, low, fast }: ModelDay, cfg: EnergyConfig): number {
  if (intake === undefined || low) return cfg.gapError
  return fast ? cfg.fastError : cfg.logError
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withBelievableBurn({ mean: [tissue = 0, burn = 0, ...others], cov }: Estimate, cfg: EnergyConfig): Estimate {
  return { mean: [tissue, clamp(burn, cfg.burnLeast, cfg.burnMost), ...others], cov }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withWaist(
  known: Estimate,
  waistCm: number | undefined,
  waistKnown: boolean,
  cfg: EnergyConfig,
): { known: Estimate; waistKnown: boolean } {
  if (waistCm === undefined) return { known, waistKnown }
  if (!waistKnown) return { known: firstWaist(known, waistCm, cfg), waistKnown: true }
  const reading = { of: [cfg.waistPerKg, 0, 0, 0, 1], value: waistCm, variance: square(cfg.waistError) }
  return { known: observe(known, reading), waistKnown }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstWaist({ mean: states, cov }: Estimate, waistCm: number, cfg: EnergyConfig): Estimate {
  const [tissue = 0] = states
  const body = cov.slice(0, 4).map((row) => row.slice(0, 4))
  const against = (body[0] ?? []).map((value) => -cfg.waistPerKg * value)
  const own = square(cfg.waistPerKg) * at(cov, 0, 0) + square(cfg.waistError)
  return {
    mean: [...states.slice(0, 4), waistCm - cfg.waistPerKg * tissue],
    cov: [...body.map((row, i) => [...row, against[i] ?? 0]), [...against, own]],
  }
}
