import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C, type EnergyConfig } from '@/config/settings/energy'
import { mean } from '@/domain/numbers'
import { type ModelDay, type ModelResult, runModel } from '@/rules/energy/model'
import { live } from '../../plugins/builders/people'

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
