import { describe, expect, it as base } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { mean } from '@/shared/utils/numbers'
import { bodyFat } from '@/shared/calculations/body/composition'
import { firstGuess } from '@/shared/calculations/energy/firstGuess'
import { type ModelDay, type ModelResult, runModel } from '@/backend/utils/energy/model'
import type { Advice } from '@/shared/schemas/energy/energy'
import { advise } from '@/backend/utils/energy/advice'
import { TRAINING_MAN } from '../../../plugins/builders/bodies'
import { paceOf } from '../../../plugins/builders/energy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('runModel, somebody who logs too little', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
      return runModel({
        days,
        guess: firstGuess(TRAINING_MAN, energyConfig()),
        fatShare: bodyFat(TRAINING_MAN).pct / 100,
        cfg: energyConfig(),
      })
    })
    .extend('month', ({ after }) => after(30))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is told what the scale lost, not a loss that food and formula make up', ({ month }) => {
    expect(firstGuess(TRAINING_MAN, energyConfig()).kcal).toBe(2991)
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
        cfg: energyConfig(),
      })
    expect(ask(month)).toMatchObject({ verdict: 'eatLess', because: 'step', plan: { kcal: 1500, limit: 'floor' } })
    expect(ask(after(40)).notes).toContain('logShort')
  })
})
