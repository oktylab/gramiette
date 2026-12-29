import { describe, expect, it } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { addDays } from '@/domain/days'
import { firstGuess } from '@/rules/energy/burn'
import { burnDoubt, burnRange } from '@/rules/energy/burnDoubt'
import { runModel } from '@/rules/energy/model'
import { HEAVY_MAN } from '../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('burnDoubt, the range of a burn on a screen', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is that of the formula for a first estimate, and narrower once the diary knows better', () => {
    // 2970 x 0.13 = 386
    expect(burnDoubt({ sd: 546, guess: 2970 }, C)).toBe(386)
    expect(burnDoubt({ sd: 245, guess: 2970 }, C)).toBe(245)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says its two ends in steps of 50', () => {
    // 2584 and 3356
    expect(burnRange(2970, 386)).toEqual([2600, 3350])
    expect(burnRange(2400, 120)).toEqual([2300, 2500])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never widens from one day to the next, also not when the first estimate ends', () => {
    const guess = firstGuess(HEAVY_MAN, C)
    // kg around the 95 of the first morning
    const swings = [0, 0.4, -0.3, 0.2, -0.5, 0.3, 0.1, -0.2, 0.4, -0.1, 0.2, -0.3, 0, 0.3]
    const after = (logged: number): number => {
      const days = Array.from({ length: logged + 1 }, (_, i) => ({
        date: addDays('2026-10-01', i),
        weightKg: 95 + (swings[i % swings.length] ?? 0),
        ...(i < logged && { intake: 2970 }),
      }))
      return burnDoubt({ sd: runModel({ days, guess, fatShare: 0.26, cfg: C }).burnSd, guess: guess.kcal }, C)
    }
    expect([5, 6, 7, 8].map(after)).toEqual([386, 386, 386, 386])
    expect([14, 21, 28].map(after)).toEqual([373, 298, 245])
  })
})
