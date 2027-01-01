import { describe, expect, it as base } from 'vitest'
import { scaleTrend, trendPerWeek } from '@/backend/utils/energy/trend'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { runModel } from '@/backend/utils/energy/model'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('trend', () => (weights: (number | undefined)[]): ReturnType<typeof scaleTrend> => {
  const days = weights.map((weightKg) => (weightKg === undefined ? {} : { weightKg }))
  return scaleTrend(days, energyConfig())
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('scaleTrend, the line of the weight', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows a straight scale, bridges a gap with more doubt, and shrugs at one absurd reading', ({ trend }) => {
    const falling = Array.from({ length: 40 }, (_, i) => 80 - 0.05 * i)
    const line = trend(falling.map((kg, i) => (i > 14 && i < 22 ? undefined : kg)))
    for (const [i, kg] of falling.entries())
      expect.soft(Math.abs((line[i]?.kg ?? NaN) - kg), `day ${i}`).toBeLessThan(0.05)
    expect(line[18]?.sd).toBeGreaterThan(line[10]?.sd ?? NaN)
    expect(trendPerWeek(line, 21)).toBeCloseTo(-0.35, 2)
    const absurd = trend(Array.from({ length: 40 }, (_, i) => (i === 20 ? 800 : 80)))
    expect(Math.abs((absurd[39]?.kg ?? NaN) - 80)).toBeLessThan(0.3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('starts with the first weigh-in, and has no pace from two', ({ trend }) => {
    const one = trend([undefined, 80, undefined]).map((point) => point && Math.round(point.kg))
    expect(one).toEqual([null, 80, 80])
    expect(trend([undefined, undefined])).toEqual([null, null])
    expect(trendPerWeek(trend([80, 79]), 21)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows nothing about food: the same scale gives the same line, whatever is logged', () => {
    const line = (eaten: { intake?: number }): (number | null)[] => {
      const days = Array.from({ length: 30 }, (_, i) => ({ date: `d${i}`, weightKg: 80 - 0.05 * i, ...eaten }))
      const guess = { kcal: 2500, sd: 400 }
      return runModel({ days, guess, fatShare: 0.25, cfg: energyConfig() }).points.map(({ trendKg }) => trendKg)
    }
    const much = line({ intake: 4000 })
    expect(line({ intake: 1000 })).toEqual(much)
    expect(line({})).toEqual(much)
  })
})
