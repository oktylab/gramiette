import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { expectedWater, nextShift, NO_SHIFT, type Shift } from '@/rules/energy/shift'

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
