import type { EnergyConfig } from '@/config/settings/energy'
import { type FirstGuess, kcalPerKg } from './burn'
import { CREATINE_DAYS } from './creatine'
import { at, type Estimate, type Mat, observe, predict, type Step, type Vec } from './kalman'
import type { ModelDay } from './model'
import { clamp, mean, square } from '@/domain/numbers'
import { expectedWater, nextShift, NO_SHIFT, type Shift } from './shift'

// The states that the model keeps, in this order in every vector and matrix:
//   tissue      fat and lean mass, moved only by energy: eaten less burned, over the energy in a kg
//   burn        kcal a day at the weight of the start; it also follows the weight up and down
//   fast water  comes and goes within days: salt, carbohydrate, the gut
//   slow water  builds up or leaves over weeks: new training, stress, a cycle, the start of a diet
//   waist       the person's own, at the weight of the start
const SCALE = [1, 0, 1, 1, 0]
export const SLOW_WATER = [0, 0, 0, 1]

// The waist exists only from the first tape reading on, so looking back leaves it out.
export const WITHOUT_WAIST = 4

// kcal a day, outside of which no burn is believed.
const LEAST_BURN = 800
const MOST_BURN = 8000

// Tissue changed since the start is mostly fat.
const FAT_OF_CHANGE = 0.8

export interface Start {
  kg: number
  fatKg: number
  guess: Pick<FirstGuess, 'kcal' | 'sd'>
  cfg: EnergyConfig
}

export interface Evening extends Step {
  shift: Shift
  /** the water that the food explains */
  waterKg: number
  waistKnown: boolean
}

interface Night {
  before: Evening
  yesterday: ModelDay
  today: ModelDay
  /** yesterday; null when nobody knows, and nothing says what is usual */
  eaten: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One evening for every day from the first weigh-in on.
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
// A day without a full log is taken as an ordinary logged day, with a lot of doubt: the mean of the two weeks around it.
export function usualIntake(days: ModelDay[]): (day: number) => number | null {
  const logged = (from: ModelDay[]): number[] =>
    from.flatMap(({ intake, fast }) => (intake === undefined || fast ? [] : [intake]))
  const all = logged(days)
  const always = all.length ? mean(all) : null
  return (day) => {
    const near = logged(days.slice(Math.max(0, day - 14), day + 15))
    return near.length >= 3 ? mean(near) : always
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The first weigh-in is tissue, plus whatever water there was that day.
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
function firstEvening({ waistCm }: ModelDay, start: Start): Evening {
  const expected = startOf(start)
  const measured = withWaist(expected, waistCm, false, start.cfg)
  return { motion: [], expected, shift: NO_SHIFT, waterKg: 0, ...measured }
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
      : observe(expected, { of: SCALE, value: today.weightKg - waterKg, variance })
  const measured = withWaist(withBelievableBurn(weighed), today.waistCm, before.waistKnown, cfg)
  return { motion, expected, shift, waterKg, ...measured }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Yesterday's food becomes this morning's body.
function overNight({ before, yesterday, today, eaten }: Night, start: Start): { motion: Mat; moved: Vec; noise: Vec } {
  const { kg: startKg, fatKg, guess, cfg } = start
  const burn = burnOn(before.known, before.shift, start)
  // with nothing logged at all, eating equals burning as far as anyone knows
  const balance = (eaten ?? burn) - burn
  const changed = (before.known.mean[0] ?? 0) - startKg
  const perKg = kcalPerKg(fatKg + FAT_OF_CHANGE * changed, balance > 0, cfg)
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
      square(cfg.slowWater) * (1 - square(cfg.slowKeep)) +
        (today.creatine ? square(cfg.creatineWater) / CREATINE_DAYS : 0),
      square(0.05),
    ],
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// kcal, one standard deviation.
function intakeError({ intake, low, fast }: ModelDay, cfg: EnergyConfig): number {
  if (intake === undefined || low) return cfg.gapError
  return fast ? cfg.fastError : cfg.logError
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function burnOn({ mean: [tissue = 0, burn = 0] }: Estimate, shift: Shift, { kg, cfg }: Start): number {
  return burn + cfg.burnPerKg * (tissue - kg) + shift.burn
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withBelievableBurn({ mean: [tissue = 0, burn = 0, ...others], cov }: Estimate): Estimate {
  return { mean: [tissue, clamp(burn, LEAST_BURN, MOST_BURN), ...others], cov }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withWaist(
  known: Estimate,
  waistCm: number | undefined,
  waistKnown: boolean,
  cfg: EnergyConfig,
): { known: Estimate; waistKnown: boolean } {
  if (!cfg.useWaist || waistCm === undefined) return { known, waistKnown }
  if (!waistKnown) return { known: firstWaist(known, waistCm, cfg), waistKnown: true }
  const reading = { of: [cfg.waistPerKg, 0, 0, 0, 1], value: waistCm, variance: square(cfg.waistError) }
  return { known: observe(known, reading), waistKnown }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The first tape reading only says what this person's waist is. Its doubt goes against that of the tissue.
function firstWaist({ mean: states, cov }: Estimate, waistCm: number, cfg: EnergyConfig): Estimate {
  const [tissue = 0] = states
  const body = cov.slice(0, WITHOUT_WAIST).map((row) => row.slice(0, WITHOUT_WAIST))
  const against = (body[0] ?? []).map((value) => -cfg.waistPerKg * value)
  const own = square(cfg.waistPerKg) * at(cov, 0, 0) + square(cfg.waistError)
  return {
    mean: [...states.slice(0, WITHOUT_WAIST), waistCm - cfg.waistPerKg * tissue],
    cov: [...body.map((row, i) => [...row, against[i] ?? 0]), [...against, own]],
  }
}
