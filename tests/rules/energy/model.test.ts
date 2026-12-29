// The burn estimate against people whose real burn is known (tests/plugins/builders/people.ts).
import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C, type EnergyConfig } from '@/config/settings/energy'
import { mean } from '@/domain/numbers'
import { type Advice, advise } from '@/rules/energy/advice'
import { bodyFat } from '@/rules/energy/body'
import { firstGuess } from '@/rules/energy/burn'
import { type ModelDay, type ModelResult, runModel } from '@/rules/energy/model'
import { expectedWater, nextShift, NO_SHIFT, type Shift } from '@/rules/energy/shift'
import { scaleTrend, trendPerWeek } from '@/rules/energy/trend'
import { TRAINING_MAN } from '../../plugins/builders/bodies'
import { paceOf } from '../../plugins/builders/energy'
import { type Life, live, type LivedDay } from '../../plugins/builders/people'

/** 0 to 1: how many lie `within` two sd of the truth */
type Crowd = Record<'bias' | 'error' | 'within', number>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('runModel, the burn estimate', () => {
  /** `crowd(life, guess, n)`: for so many people of one kind of life, how far off the estimate is on their last day */
  const it = base.extend('crowd', () => (life: Life, guess = 2500, n = 60): Crowd => {
    const people = Array.from({ length: n }, (_, i) => {
      const days = live(i + 1, { ...life, fatKg: [10, 20, 32][(i + 1) % 3] })
      const { burn, burnSd } = runModel({
        days,
        guess: { kcal: guess, sd: 0.13 * guess },
        fatShare: 0.25,
        // it changes only the days before, which is tested below, and takes half of the time
        cfg: { ...C, smoothPast: false },
      })
      return { off: burn - (days.at(-1)?.trueBurn ?? NaN), burnSd }
    })
    return {
      bias: mean(people.map(({ off }) => off)),
      error: mean(people.map(({ off }) => Math.abs(off))),
      within: people.filter(({ off, burnSd }) => Math.abs(off) < 2 * burnSd).length / n,
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('finds the real burn within about 120 kcal after four months, whatever the first guess', ({ crowd }) => {
    for (const guess of [2100, 2500, 2900]) {
      const c = crowd({}, guess)
      expect(c.error, `guess ${guess}`).toBeLessThan(120)
      expect(Math.abs(c.bias), `guess ${guess}`).toBeLessThan(60)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says how sure it is, honestly: the truth lies within two sd nearly always', ({ crowd }) => {
    // 200 people: with 60 the share swings by several points from luck alone
    for (const water of [
      () => 0,
      (i: number) => Math.sin((2 * Math.PI * i) / 28),
      (i: number) => -1.5 * (1 - Math.exp(-i / 3)),
    ])
      expect(crowd({ water }, 2500, 200).within).toBeGreaterThan(0.88)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not take the first week of a diet for fat', ({ crowd }) => {
    // 1.5 kg of water gone in days: read as fat it would be 1,500 kcal a day more burn
    const c = crowd({ days: 21, water: (i) => -1.5 * (1 - Math.exp(-i / 3)) })
    expect(c.bias).toBeGreaterThan(-60)
    expect(c.bias).toBeLessThan(260)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is less fooled by water that hides fat loss when there is a tape', ({ crowd }) => {
    const hides = { days: 28, water: (i: number) => 1.5 * Math.min(1, i / 28) }
    const without = crowd(hides)
    const withTape = crowd({ ...hides, waist: true })
    expect(Math.abs(withTape.bias)).toBeLessThan(Math.abs(without.bias))
    expect(without.within).toBeGreaterThan(0.85)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('copes with gaps: 60 % of days logged, two weigh-ins a week', ({ crowd }) => {
    const c = crowd({ logs: 0.6, weighs: 0.28 }, 2800)
    expect(c.error).toBeLessThan(170)
    expect(c.within).toBeGreaterThan(0.88)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works for gaining too', ({ crowd }) => {
    expect(crowd({ deficit: -250, water: (i) => 1 - Math.exp(-i / 4) }).error).toBeLessThan(120)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a salty weekend moves it by less than its own doubt, and by clearly less when the days are tagged', () => {
    const shift = (tag: boolean): number =>
      mean(
        Array.from({ length: 40 }, (_, s) => {
          const plain = live(s + 1)
          const salty = live(s + 1, { water: (i) => (i >= 30 && i <= 32 ? 1.8 : 0) }).map((d, i) =>
            tag && i >= 30 && i <= 32 ? { ...d, tagged: true } : d,
          )
          const at = (days: LivedDay[]): ModelResult =>
            runModel({
              days: days.slice(0, 33),
              guess: { kcal: 2500, sd: 325 },
              fatShare: 0.25,
              cfg: C,
            })
          return (at(salty).burn - at(plain).burn) / at(plain).burnSd
        }),
      )
    expect(Math.abs(shift(false))).toBeLessThan(1)
    expect(Math.abs(shift(true))).toBeLessThan(0.7 * Math.abs(shift(false)))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('with nothing logged keeps the guess and stays unsure', () => {
    const days = live(1, { logs: 0 })
    const m = runModel({ days, guess: { kcal: 2400, sd: 312 }, fatShare: 0.25, cfg: C })
    expect(Math.abs(m.burn - 2400)).toBeLessThan(200)
    expect(m.certainty).toBeLessThan(0.2)
    expect(m.kgPerWeek).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('every constant can be changed', () => {
    const days = live(3)
    const burn = (cfg: Partial<EnergyConfig>): ModelResult =>
      runModel({ days, guess: { kcal: 2900, sd: 377 }, fatShare: 0.25, cfg: { ...C, ...cfg } })
    const base = burn({})
    for (const c of [
      { fatKcal: 8000 },
      { leanKcal: 1000 },
      { forbes: 5 },
      { burnPerKg: 5 },
      { intakeFollow: 0 },
      { followDays: 20 },
      { startWater: 0 },
      { startWaterDays: 15 },
      { startWaterMost: 0.1 },
      { burnDrift: 30 },
      { fastWater: 1.2 },
      { fastKeep: 0.3 },
      { slowWater: 2 },
      { slowKeep: 0.9 },
      { scaleError: 0.8 },
      { logError: 400 },
      { gapError: 900 },
    ])
      expect(burn(c), JSON.stringify(c)).not.toEqual(base)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('nextShift and expectedWater, what follows a change in eating by itself', () => {
  /** `after(days, kcal)`: so long on so much, from 2500; `water(days, kcal, burn, cfg)`: the kg of water that it took */
  const it = base
    .extend(
      'after',
      () =>
        (days: number, kcal: number): Shift =>
          Array.from({ length: days }).reduce<Shift>((s) => nextShift(s, kcal, 2500, C), NO_SHIFT),
    )
    .extend(
      'water',
      ({ after }) =>
        (days: number, kcal: number, burn = 2500, cfg = C): number =>
          expectedWater(after(days, kcal), burn, 2500, cfg),
    )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('500 kcal less: burn 120 lower within weeks, 0.4 kg of water gone within days', ({ after, water }) => {
    expect(after(1, 2000).burn).toBeCloseTo(-17.14, 2) // -500 × 0.24 ÷ 7
    expect(after(90, 2000).burn).toBeCloseTo(-120, 2)
    expect(water(1, 2000)).toBeCloseTo(-0.08, 5) // -500 × 0.8 g ÷ 5
    expect(water(90, 2000)).toBeCloseTo(-0.4, 5)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a burn lower than the guess makes the cut smaller, and its water too', ({ water }) => {
    // a burn of 1880 holds its weight at (1880 - 0.24 × 2500) ÷ 0.76 = 1684: eating 1500 is a cut of 184, not of 1000
    expect(water(90, 1500, 1880)).toBeCloseTo(-0.147, 2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never expects more than the most, either way', ({ water }) => {
    const cfg = { ...C, startWaterMost: 0.3 }
    expect(water(90, 2000, 2500, cfg)).toBeCloseTo(-0.3, 5)
    expect(water(90, 3000, 2500, cfg)).toBeCloseTo(0.3, 5)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('runModel, one person', () => {
  /** `run(days, cfg)`: the estimate from a guess of 2500; `steady(n, more)`: n days at 2500 kcal and 80 kg, but for `more` */
  const it = base
    .extend(
      'run',
      () =>
        (days: ModelDay[], cfg: Partial<EnergyConfig> = {}): ModelResult =>
          runModel({ days, guess: { kcal: 2500, sd: 325 }, fatShare: 0.25, cfg: { ...C, ...cfg } }),
    )
    .extend(
      'steady',
      () =>
        (n: number, more: (i: number) => Partial<ModelDay> = () => ({})): ModelDay[] =>
          Array.from({ length: n }, (_, i) => ({ date: `d${i}`, intake: 2500, weightKg: 80, ...more(i) })),
    )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('eats what the guess says and stays the same: nothing moves', ({ run, steady }) => {
    const m = run(steady(60))
    expect(m).toMatchObject({ burn: 2500, maintenance: 2500 })
    expect(m.tissueKg).toBeCloseTo(80, 5)
    expect(m.kgPerWeek).toBeCloseTo(0, 5)
    // two months took away more than half of the first doubt
    expect(m.burnSd).toBeLessThan(325 / 2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('holding the weight needs more than the burn seen on a diet', ({ run, steady }) => {
    // burn = maintenance - 0.24 × (maintenance - eaten), so maintenance = burn + 0.24 ÷ 0.76 × (burn - eaten)
    const m = run(steady(100, (i) => ({ intake: 2000, weightKg: 80 - 0.04 * i })))
    expect(m.burn).toBeGreaterThan(2100)
    expect(Math.abs(m.maintenance - (m.burn + 0.3158 * (m.burn - 2000)))).toBeLessThan(2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('no weigh-in at all: the guess, with all its doubt', ({ run, steady }) => {
    expect(run(steady(30, () => ({ weightKg: undefined })))).toMatchObject({
      burn: 2500,
      burnSd: 325,
      maintenance: 2500,
      certainty: 0,
      tissueKg: null,
      trendKg: null,
      trendKgPerWeek: null,
      kgPerWeek: null,
      scaleKgPerWeek: null,
    })
    expect(run([])).toMatchObject({ burn: 2500, burnSd: 325, points: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('one absurd weigh-in (800 instead of 80) is all but ignored', ({ run, steady }) => {
    const m = run(steady(60, (i) => (i === 40 ? { weightKg: 800 } : {})))
    expect(m.tissueKg).toBeCloseTo(80, 0)
    expect(Math.abs(m.burn - 2500)).toBeLessThan(60)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('three weeks away: carries on, less sure', ({ run, steady }) => {
    const away = run(steady(60, (i) => (i >= 39 ? { intake: undefined, weightKg: undefined } : {})))
    expect(Math.abs(away.burn - 2500)).toBeLessThan(20)
    expect(away.burnSd).toBeGreaterThan(run(steady(60)).burnSd)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a day that looks half logged moves it less than one that is sure', ({ run, steady }) => {
    const small = (low: boolean): ModelResult => run(steady(40, (i) => (i === 38 ? { intake: 600, low } : {})))
    const sdOf = (low: boolean): number => small(low).points.at(39)?.tissueSd ?? NaN
    expect(sdOf(true)).toBeGreaterThan(sdOf(false))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('"my life changed" opens the doubt that day, by 250 kcal', ({ run, steady }) => {
    const at = (change: boolean): ModelResult =>
      run(
        steady(61, (i) => (change && i === 60 ? { lifeChange: true } : {})),
        { smoothPast: false },
      )
    const [calm, changed] = [at(false).burnSd, at(true).burnSd]
    // variances add up; the day's weigh-in takes a little back
    expect(changed).toBeGreaterThan(0.97 * Math.hypot(calm, 250))
    expect(changed).toBeLessThanOrEqual(Math.ceil(Math.hypot(calm, 250)))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('looking back changes no number of today', ({ run }) => {
    const days = live(7, { days: 90 })
    const { points: seen, ...now } = run(days)
    const { points: then, ...same } = run(days, { smoothPast: false })
    expect(now).toEqual(same)
    const [last, before] = [seen.at(-1), then.at(-1)]
    expect(last?.tissueKg).toBeCloseTo(before?.tissueKg ?? NaN, 6)
    expect(last?.burn).toBeCloseTo(before?.burn ?? NaN, 6)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the past, seen again with what came after, is nearer to the truth', ({ run }) => {
    // of 60 people, without the days at either end
    const off = (of: 'tissue' | 'burn', smoothPast: boolean): number =>
      mean(
        Array.from({ length: 60 }, (_, i) => live(i + 1, { days: 90 })).flatMap((days) =>
          run(days, { smoothPast })
            .points.slice(14, 76)
            .map(({ tissueKg, burn }, i) => {
              const { trueKg = NaN, trueBurn = NaN } = days.at(i + 14) ?? {}
              return Math.abs(of === 'tissue' ? (tissueKg ?? NaN) - trueKg : burn - trueBurn)
            }),
        ),
      )
    expect(off('tissue', true)).toBeLessThan(off('tissue', false))
    expect(off('burn', true)).toBeLessThan(off('burn', false))
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('runModel, somebody who logs too little', () => {
  /**
   * `after(last)`: the estimate on that day for a man who trains three days a week. The formula says 2991 kcal; 1364 are
   * logged, one day only breakfast; the scale falls by 55 g a day with a wave of half a kilo. `month`: after 30 days
   */
  const it = base
    .extend('after', () => (last: number): ModelResult => {
      const days = Array.from({ length: last + 1 }, (_, i): ModelDay => {
        const n = last - i
        const intake = (n === 9 ? 321 : 1364) * (1 + Math.sin(n * 2.1) * 0.15)
        return {
          date: `d${i}`,
          weightKg: Math.round((82.4 - i * 0.055 + Math.sin(n * 1.7) * 0.5) * 10) / 10,
          ...(n ? { intake } : {}),
          ...(n === 9 ? { low: true } : {}),
        }
      })
      return runModel({ days, guess: firstGuess(TRAINING_MAN, C), fatShare: bodyFat(TRAINING_MAN).pct / 100, cfg: C })
    })
    .extend('month', ({ after }) => after(30))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is told what the scale lost, not a loss that food and formula make up', ({ month }) => {
    expect(firstGuess(TRAINING_MAN, C).kcal).toBe(2991) // 1801.5 × 1.66, half as much again as food and scale allow
    expect(month.trendKg).toBeCloseTo(80.75, 0)
    expect(Math.abs((month.trendKg ?? NaN) - (month.points.at(0)?.trendKg ?? NaN) + 1.65)).toBeLessThan(0.15)
    expect(Math.abs((month.trendKgPerWeek ?? NaN) + 0.385)).toBeLessThan(0.05)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the line runs through the dots in every week, the first one too', ({ month }) => {
    for (let w = 0; w < 28; w += 7)
      expect(
        Math.abs(mean(month.points.slice(w, w + 7).map((p) => (p.trendKg ?? NaN) - (p.scaleKg ?? NaN)))),
        `week ${w / 7 + 1}`,
      ).toBeLessThan(0.1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the burn comes down to what log and scale say together, and no water is claimed', ({ month }) => {
    // 1329 eaten + 0.055 kg × 6725 kcal = 1699
    expect(Math.abs(month.burn - 1699)).toBeLessThan(100)
    expect(month.hiddenSure).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('the check-in goes down in steps, and says that the log misses food once it is sure', ({ after, month }) => {
    const ask = (model: ModelResult): Advice =>
      advise({
        model,
        pace: paceOf(),
        body: { ...TRAINING_MAN, weightKg: model.trendKg ?? NaN },
        current: 2100,
        phaseDays: 30,
        cfg: C,
      })
    expect(ask(month)).toMatchObject({ verdict: 'eatLess', because: 'step', plan: { kcal: 1500, limit: 'floor' } })
    // nobody of this build burns under 1919 (Bajunaid 2025)
    expect(ask(after(40)).notes).toContain('logShort')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('scaleTrend, the weight line', () => {
  /** `trend(weights)`: the line through a weigh-in a day, undefined where there was none */
  const it = base.extend('trend', () => (weights: (number | undefined)[]): ReturnType<typeof scaleTrend> => {
    const days = weights.map((weightKg) => ({ weightKg }))
    return scaleTrend(days, C)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows nothing about food: the same scale gives the same line, whatever is logged', () => {
    const line = (intake?: number): (number | null)[] =>
      runModel({
        days: Array.from({ length: 30 }, (_, i) => ({ date: `d${i}`, weightKg: 80 - 0.05 * i, intake })),
        guess: { kcal: 2500, sd: 400 },
        fatShare: 0.25,
        cfg: C,
      }).points.map((p) => p.trendKg)
    expect(line(1000)).toEqual(line(4000))
    expect(line()).toEqual(line(4000))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows a straight scale exactly enough, bridges a gap, and shrugs at one absurd reading', ({ trend }) => {
    const straight = trend(Array.from({ length: 40 }, (_, i) => (i > 14 && i < 22 ? undefined : 80 - 0.05 * i)))
    for (const [i, p] of straight.entries())
      expect(Math.abs((p?.kg ?? NaN) - (80 - 0.05 * i)), `day ${i}`).toBeLessThan(0.05)
    expect(straight[18]?.sd).toBeGreaterThan(straight[10]?.sd ?? NaN)
    expect(
      Math.abs((trend(Array.from({ length: 40 }, (_, i) => (i === 20 ? 800 : 80)))[39]?.kg ?? NaN) - 80),
    ).toBeLessThan(0.3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('starts with the first weigh-in; one is a point, none is nothing', ({ trend }) => {
    expect(trend([undefined, 80, undefined]).map((p) => p && Math.round(p.kg))).toEqual([null, 80, 80])
    expect(trend([undefined, undefined])).toEqual([null, null])
    expect(trendPerWeek(trend([80, 79]), 21)).toBeNull()
  })
})
