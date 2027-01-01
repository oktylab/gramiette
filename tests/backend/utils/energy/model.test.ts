import { describe, expect, it as base } from 'vitest'
import { energyConfig, type EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { burnDoubt, firstGuess } from '@/shared/calculations/energy/firstGuess'
import { type ModelDay, type ModelResult, runModel } from '@/backend/utils/energy/model'
import { bodyFat } from '@/shared/calculations/body/composition'
import { HEAVY_MAN, TRAINING_MAN } from '../../../plugins/builders/bodies'
import { type Life, live, type LivedDay } from '../../../plugins/builders/people'
import { average } from '../../../plugins/builders/average'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Crowd = Record<'bias' | 'error' | 'within', number>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'run',
    () =>
      (days: ModelDay[], cfg: Partial<EnergyConfig> = {}): ModelResult =>
        runModel({ days, guess: { kcal: 2500, sd: 325 }, fatShare: 0.25, cfg: { ...energyConfig(), ...cfg } }),
  )
  .extend(
    'steady',
    () =>
      (many: number, more: (day: number) => Partial<ModelDay> = () => ({})): ModelDay[] =>
        Array.from({ length: many }, (_, i) => ({ date: `d${i}`, intake: 2500, weightKg: 80, ...more(i) })),
  )
  .extend('crowd', () => (life: Life, kcal = 2500, many = 60): Crowd => {
    const people = Array.from({ length: many }, (_, i) => {
      const days = live(i + 1, { ...life, fatKg: [10, 20, 32][(i + 1) % 3] ?? NaN })
      const cfg = { ...energyConfig(), smoothPast: false }
      const { burn, burnSd } = runModel({ days, guess: { kcal, sd: 0.13 * kcal }, fatShare: 0.25, cfg })
      return { off: burn - (days.at(-1)?.trueBurn ?? NaN), burnSd }
    })
    return {
      bias: average(people.map(({ off }) => off)),
      error: average(people.map(({ off }) => Math.abs(off))),
      within: people.filter(({ off, burnSd }) => Math.abs(off) < 2 * burnSd).length / many,
    }
  })
  .extend('logsTooLittle', () => (last: number): ModelResult => {
    const days = Array.from({ length: last + 1 }, (_, i): ModelDay => {
      const left = last - i
      const isLow = left === 9
      const intake = (isLow ? 321 : 1364) * (1 + Math.sin(left * 2.1) * 0.15)
      const weightKg = Math.round((82.4 - i * 0.055 + Math.sin(left * 1.7) * 0.5) * 10) / 10
      return { date: `d${i}`, weightKg, ...(left && { intake }), ...(isLow && { low: true }) }
    })
    const guess = firstGuess(TRAINING_MAN, energyConfig())
    return runModel({ days, guess, fatShare: bodyFat(TRAINING_MAN).pct / 100, cfg: energyConfig() })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the burn of one person', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the guess, with all its doubt, until there is a scale and food', ({ run, steady }) => {
    const unknown = { burn: 2500, burnSd: 325, maintenance: 2500, certainty: 0 }
    const noPace = { tissueKg: null, trendKg: null, trendKgPerWeek: null, kgPerWeek: null, scaleKgPerWeek: null }
    expect(run([])).toMatchObject({ ...unknown, points: [] })
    const neverWeighed = steady(30).map(({ weightKg: _weightKg, ...day }) => day)
    expect(run(neverWeighed)).toMatchObject({ ...unknown, ...noPace })
    const neverLogged = run(live(1, { logs: 0 }))
    expect(Math.abs(neverLogged.burn - 2500)).toBeLessThan(200)
    expect(neverLogged.certainty).toBeLessThan(0.2)
    expect(neverLogged.kgPerWeek).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands still for who stays the same, whatever one absurd weigh-in says', ({ run, steady }) => {
    const calm = run(steady(60))
    expect(calm).toMatchObject({ burn: 2500, maintenance: 2500 })
    expect(calm.tissueKg).toBeCloseTo(80, 5)
    expect(calm.kgPerWeek).toBeCloseTo(0, 5)
    expect(calm.burnSd).toBeLessThan(325 / 2)
    const absurd = run(steady(60, (i) => (i === 40 ? { weightKg: 800 } : {})))
    expect(absurd.tissueKg).toBeCloseTo(80, 0)
    expect(Math.abs(absurd.burn - 2500)).toBeLessThan(60)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is less sure after weeks away, after a day half logged, and by 250 kcal when life changed', ({ run, steady }) => {
    const calm = run(steady(60))
    const away = run(steady(60).map((day, i) => (i >= 39 ? { date: day.date } : day)))
    expect(Math.abs(away.burn - 2500)).toBeLessThan(20)
    expect(away.burnSd).toBeGreaterThan(calm.burnSd)
    const small = (low: boolean): number =>
      run(steady(40, (i) => (i === 38 ? { intake: 600, low } : {}))).points.at(39)?.tissueSd ?? NaN
    expect(small(true)).toBeGreaterThan(small(false))
    const doubt = (lifeChange: boolean): number =>
      run(
        steady(61, (i) => (lifeChange && i === 60 ? { lifeChange } : {})),
        { smoothPast: false },
      ).burnSd
    const opened = Math.hypot(doubt(false), 250)
    expect(doubt(true)).toBeGreaterThan(0.97 * opened)
    expect(doubt(true)).toBeLessThanOrEqual(Math.ceil(opened))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is lower on a diet than what holds the weight', ({ run, steady }) => {
    const { burn, maintenance } = run(steady(100, (i) => ({ intake: 2000, weightKg: 80 - 0.04 * i })))
    expect(burn).toBeGreaterThan(2100)
    const followsTheFood = 0.24 / (1 - 0.24)
    expect(Math.abs(maintenance - (burn + followsTheFood * (burn - 2000)))).toBeLessThan(2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is shown with a range that never gets wider, the end of the first estimate included', () => {
    const guess = firstGuess(HEAVY_MAN, energyConfig())
    const swings = [0, 0.4, -0.3, 0.2, -0.5, 0.3, 0.1, -0.2, 0.4, -0.1, 0.2, -0.3, 0, 0.3]
    const after = (logged: number): number => {
      const days = Array.from({ length: logged + 1 }, (_, i) => ({
        date: `d${i}`,
        weightKg: 95 + (swings[i % swings.length] ?? 0),
        ...(i < logged && { intake: 2970 }),
      }))
      const { burnSd } = runModel({ days, guess, fatShare: 0.26, cfg: energyConfig() })
      return burnDoubt({ sd: burnSd, guess: guess.kcal }, energyConfig())
    }
    expect([0, 5, 6, 7, 8, 14, 21, 28].map(after)).toEqual([386, 386, 386, 386, 386, 373, 298, 245])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the past, seen again with what came after', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nearer to the truth, and changes no number of today', ({ run }) => {
    const lives = Array.from({ length: 60 }, (_, i) => live(i + 1, { days: 90 }))
    const [first = []] = lives
    const { points: seen, ...now } = run(first)
    const { points: then, ...same } = run(first, { smoothPast: false })
    expect(now).toEqual(same)
    expect(seen.at(-1)?.tissueKg).toBeCloseTo(then.at(-1)?.tissueKg ?? NaN, 6)
    expect(seen.at(-1)?.burn).toBeCloseTo(then.at(-1)?.burn ?? NaN, 6)

    const off = (smoothPast: boolean): Record<'tissue' | 'burn', number> => {
      const days = lives.flatMap((lived) => {
        const { points } = run(lived, { smoothPast })
        return points.slice(14, 76).map((point, i) => ({ point, truth: lived.at(i + 14) }))
      })
      return {
        tissue: average(days.map(({ point, truth }) => Math.abs((point.tissueKg ?? NaN) - (truth?.trueKg ?? NaN)))),
        burn: average(days.map(({ point, truth }) => Math.abs(point.burn - (truth?.trueBurn ?? NaN)))),
      }
    }
    const [again, once] = [off(true), off(false)]
    expect(again.tissue).toBeLessThan(once.tissue)
    expect(again.burn).toBeLessThan(once.burn)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the burn of many people whose burn is known', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is found within 120 kcal after four months, whatever the guess, losing or gaining', ({ crowd }) => {
    for (const guess of [2100, 2500, 2900]) {
      const { error, bias } = crowd({}, guess)
      expect(error, `guess ${guess}`).toBeLessThan(120)
      expect(Math.abs(bias), `guess ${guess}`).toBeLessThan(60)
    }
    expect(crowd({ deficit: -250, water: (i) => 1 - Math.exp(-i / 4) }).error, 'gaining').toBeLessThan(120)
    const gaps = crowd({ logs: 0.6, weighs: 0.28 }, 2800)
    expect(gaps.error, 'four days of ten logged, two weigh-ins a week').toBeLessThan(170)
    expect(gaps.within).toBeGreaterThan(0.88)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is honest about its doubt, and little fooled by water', ({ crowd }) => {
    const leaves = (day: number): number => -1.5 * (1 - Math.exp(-day / 3))
    const waters = {
      none: () => 0,
      'comes and goes in a month': (day: number) => Math.sin((2 * Math.PI * day) / 28),
      'leaves in the first week': leaves,
    }
    for (const [what, water] of Object.entries(waters))
      expect(crowd({ water }, 2500, 200).within, what).toBeGreaterThan(0.88)
    const { bias } = crowd({ days: 21, water: leaves })
    expect(bias, 'the first week of a diet is not taken for fat').toBeGreaterThan(-60)
    expect(bias).toBeLessThan(260)
    const hides = { days: 28, water: (day: number) => 1.5 * Math.min(1, day / 28) }
    const [without, withTape] = [crowd(hides), crowd({ ...hides, waist: true })]
    expect(Math.abs(withTape.bias), 'a tape sees what the scale does not').toBeLessThan(Math.abs(without.bias))
    expect(without.within).toBeGreaterThan(0.85)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves by less than its doubt after a salty weekend, and by less when the days are tagged', ({ run }) => {
    const isSalty = (day: number): boolean => day >= 30 && day <= 32
    const moved = (tagged: boolean): number => {
      const shifts = Array.from({ length: 40 }, (_, seed) => {
        const salty = live(seed + 1, { water: (day) => (isSalty(day) ? 1.8 : 0) })
        const said = salty.map((day, i) => (tagged && isSalty(i) ? { ...day, tagged } : day))
        const [after, before] = [said, live(seed + 1)].map((days: LivedDay[]) => run(days.slice(0, 33)))
        return ((after?.burn ?? NaN) - (before?.burn ?? NaN)) / (before?.burnSd ?? NaN)
      })
      return Math.abs(average(shifts))
    }
    expect(moved(false)).toBeLessThan(1)
    expect(moved(true)).toBeLessThan(0.7 * moved(false))
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('somebody who logs too little', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is told what the scale lost, and a burn that log and scale agree on, with no water made up', ({
    logsTooLittle,
  }) => {
    const { points, trendKg, trendKgPerWeek, burn, hiddenSure } = logsTooLittle(30)
    expect(trendKg).toBeCloseTo(80.75, 0)
    expect(Math.abs((trendKg ?? NaN) - (points.at(0)?.trendKg ?? NaN) + 1.65)).toBeLessThan(0.15)
    expect(Math.abs((trendKgPerWeek ?? NaN) + 0.385)).toBeLessThan(0.05)
    for (const week of [0, 1, 2, 3]) {
      const dots = points.slice(7 * week, 7 * week + 7)
      const above = average(dots.map((day) => (day.trendKg ?? NaN) - (day.scaleKg ?? NaN)))
      expect(Math.abs(above), `the line runs through the dots of week ${week + 1}`).toBeLessThan(0.1)
    }
    expect(Math.abs(burn - 1699), 'from a guess of 2991').toBeLessThan(100)
    expect(hiddenSure).toBe(false)
  })
})
