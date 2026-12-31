import { describe, expect, it } from 'vitest'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { addDays } from '@/shared/utils/days'
import { burnDoubt, burnRange, firstGuess } from '@/shared/calculations/energy/firstGuess'
import { runModel } from '@/backend/utils/energy/model'
import { HEAVY_MAN } from '../../../plugins/builders/bodies'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('burnDoubt, the range of a burn on a screen', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is that of the formula for a first estimate, and narrower once the diary knows better', () => {
    expect(burnDoubt({ sd: 546, guess: 2970 }, energyConfig())).toBe(386)
    expect(burnDoubt({ sd: 245, guess: 2970 }, energyConfig())).toBe(245)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says its two ends in steps of 50', () => {
    expect(burnRange(2970, 386)).toEqual([2600, 3350])
    expect(burnRange(2400, 120)).toEqual([2300, 2500])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('never widens from one day to the next, also not when the first estimate ends', () => {
    const guess = firstGuess(HEAVY_MAN, energyConfig())
    const swings = [0, 0.4, -0.3, 0.2, -0.5, 0.3, 0.1, -0.2, 0.4, -0.1, 0.2, -0.3, 0, 0.3]
    const after = (logged: number): number => {
      const days = Array.from({ length: logged + 1 }, (_, i) => ({
        date: addDays('2026-10-01', i),
        weightKg: 95 + (swings[i % swings.length] ?? 0),
        ...(i < logged && { intake: 2970 }),
      }))
      return burnDoubt(
        { sd: runModel({ days, guess, fatShare: 0.26, cfg: energyConfig() }).burnSd, guess: guess.kcal },
        energyConfig(),
      )
    }
    expect([5, 6, 7, 8].map(after)).toEqual([386, 386, 386, 386])
    expect([14, 21, 28].map(after)).toEqual([373, 298, 245])
  })
})
