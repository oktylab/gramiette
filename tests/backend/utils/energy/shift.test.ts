import { describe, expect, it as base } from 'vitest'
import { expectedWater, nextShift, type Shift } from '@/backend/utils/energy/shift'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('after', () => (days: number, kcal: number): Shift => {
    const start = { burn: 0, eaten: 0, settled: 0 }
    return Array.from({ length: days }).reduce<Shift>((now) => nextShift(now, kcal, 2500, energyConfig()), start)
  })
  .extend(
    'water',
    ({ after }) =>
      (days: number, kcal: number, burn = 2500, cfg = energyConfig()): number =>
        expectedWater(after(days, kcal), burn, 2500, cfg),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what follows a change in eating by itself', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a burn 24 % of the cut lower within weeks, and 0.8 g of water a kcal within days', ({ after, water }) => {
    expect(after(1, 2000).burn).toBeCloseTo(-17.14, 2)
    expect(after(90, 2000).burn).toBeCloseTo(-120, 2)
    expect(water(1, 2000)).toBeCloseTo(-0.08, 5)
    expect(water(90, 2000)).toBeCloseTo(-0.4, 5)
    expect(water(90, 1500, 1880), 'a lower burn makes the cut smaller').toBeCloseTo(-0.147, 2)
    const cfg = { ...energyConfig(), startWaterMost: 0.3 }
    expect(water(90, 2000, 2500, cfg), 'no more than the most').toBeCloseTo(-0.3, 5)
    expect(water(90, 3000, 2500, cfg), 'nor the other way').toBeCloseTo(0.3, 5)
  })
})
