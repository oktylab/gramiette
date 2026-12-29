import { describe, expect, it as base } from 'vitest'
import { DEFAULT_ENERGY_CONFIG as C } from '@/config/settings/energy'
import { steadily } from '@/rules/energy/forecast'
import { MEASURED_MAN } from '../../plugins/builders/bodies'

/** `arrives(eats, targetKg)`: in how many days from 80 kg, when nothing changes */
const it = base.extend(
  'arrives',
  () =>
    (eats: number, targetKg: number | null = 74): number | null =>
      steadily({ body: MEASURED_MAN, maintenance: 2600, eats, targetKg, cfg: C }).daysToGoal,
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('steadily, the days of now, kept up', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('start like the plan with the same food, and end at the goal weight', () => {
    const { days, daysToGoal } = steadily({ body: MEASURED_MAN, maintenance: 2600, eats: 2086, targetKg: 74, cfg: C })
    expect(days[1]).toBeCloseTo(79.943, 3)
    expect(days).toHaveLength((daysToGoal ?? 0) + 1)
    expect(days.at(-1)).toBeCloseTo(74, 1)
    // 6 kg less take 6 x 23.7 = 142 kcal off the burn, so 443 are missing on the mean day: 443 x 0.76 / 6832 = 0.049 kg
    expect(Math.abs((daysToGoal ?? 0) - 6 / 0.049)).toBeLessThan(10)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have no day when the food holds the weight or puts it on', ({ arrives }) => {
    expect(arrives(2600)).toBeNull()
    expect(arrives(2900)).toBeNull()
    // half the deficit is used up after 0.5 x 300 / 23.7 = 6.3 kg, all of it after 12.7: 65 kg never comes
    expect(arrives(2300, 65)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('go up to a goal above, and are there at once on the goal', ({ arrives }) => {
    expect(arrives(2900, 82)).toBeGreaterThan(0)
    expect(arrives(2086, 80)).toBe(0)
    expect(arrives(2086, null)).toBeNull()
  })
})
