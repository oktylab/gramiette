import { describe, expect, it as base } from 'vitest'
import { energyConfig, type EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { mean } from '@/shared/utils/numbers'
import { type ModelResult, runModel } from '@/backend/utils/energy/model'
import { type Life, live, type LivedDay } from '../../../plugins/builders/people'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Crowd = Record<'bias' | 'error' | 'within', number>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('runModel, the burn estimate', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  const it = base.extend('crowd', () => (life: Life, guess = 2500, n = 60): Crowd => {
    const people = Array.from({ length: n }, (_, i) => {
      const days = live(i + 1, { ...life, fatKg: [10, 20, 32][(i + 1) % 3] ?? NaN })
      const { burn, burnSd } = runModel({
        days,
        guess: { kcal: guess, sd: 0.13 * guess },
        fatShare: 0.25,
        cfg: { ...energyConfig(), smoothPast: false },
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
              cfg: energyConfig(),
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
    const m = runModel({ days, guess: { kcal: 2400, sd: 312 }, fatShare: 0.25, cfg: energyConfig() })
    expect(Math.abs(m.burn - 2400)).toBeLessThan(200)
    expect(m.certainty).toBeLessThan(0.2)
    expect(m.kgPerWeek).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('every constant can be changed', () => {
    const days = live(3)
    const burn = (cfg: Partial<EnergyConfig>): ModelResult =>
      runModel({ days, guess: { kcal: 2900, sd: 377 }, fatShare: 0.25, cfg: { ...energyConfig(), ...cfg } })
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
