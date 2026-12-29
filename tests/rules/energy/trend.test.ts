import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { runModel } from '@/rules/energy/model'
import { scaleTrend, trendPerWeek } from '@/rules/energy/trend'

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
